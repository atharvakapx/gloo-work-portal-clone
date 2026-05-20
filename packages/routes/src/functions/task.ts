import type { Task, User } from "@gloo-work-portal/api-types";
import {
    buildFilterQuery,
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import {
    NOTIFICATION_TYPES,
    PROJECT_ACCESS_TYPES,
    PROJECT_TYPE,
    TASK_STATUS,
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    projectAccessTable,
    projectTable,
    taskAssigneeTable,
    taskLogsTable,
    taskTable,
    taskTemplateSubtaskAssigneeTable,
    taskTemplateSubtaskTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewProjectAccess,
    NewTask,
    NewTaskAssignee,
    NewTimeEntry,
} from "@gloo-work-portal/db/types";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/notifications";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateTaskSchema,
    UpdateTaskSchema,
} from "@gloo-work-portal/validators/task";
import {
    SQL,
    and,
    asc,
    count,
    countDistinct,
    desc,
    eq,
    inArray,
    isNotNull,
    isNull,
    ne,
    or,
    sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

const ALLOWED_SORT_COLUMNS = ["title", "createdAt", "startDate", "dueDate"];
const ALLOWED_SEARCH_COLUMNS = ["title"];
const ALLOWED_FILTER_COLUMNS = ["status", "projectId", "startDate", "dueDate"];
const DEFAULT_ESTIMATED_HOURS = 0.5;

function getTaskSelect() {
    return {
        id: taskTable.id,
        title: taskTable.title,
        description: taskTable.description,
        startDate: taskTable.startDate,
        dueDate: taskTable.dueDate,
        status: taskTable.status,
        projectId: taskTable.projectId,
        createdAt: taskTable.createdAt,
        isUrgent: taskTable.isUrgent,
        isBillable: taskTable.isBillable,
        additionalLinks: taskTable.additionalLinks,
        parentTaskId: taskTable.parentTaskId,
        // Scheduling fields for time manager integration
        startTime: taskTable.startTime,
        endTime: taskTable.endTime,
        estimatedHours: taskTable.estimatedHours,
        subtaskCount: sql<number>`
            COALESCE(
                (SELECT COUNT(*)
                 FROM ${taskTable} AS subtasks
                 WHERE subtasks.parent_task_id = ${taskTable.id}
                 AND subtasks.is_deleted = false),
                0
            )
        `.as("subtask_count"),
        totalTimeMinutes: sql<number | null>`
            (
    SELECT COALESCE(SUM(CAST(${timeEntryTable.durationInHours} AS NUMERIC)) * 60, 0)
                FROM ${timeEntryTable}
                WHERE ${timeEntryTable.taskId} = ${taskTable.id}
                AND ${timeEntryTable.isDeleted} = false
             )
        `.as("total_time_minutes"),

        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

function getTaskAssigneeSelect() {
    return {
        id: users.id,
        name: users.name,
        email: users.email,
    };
}

/**
 * Check if a user is an assignee of a specific task
 */
export async function isUserTaskAssignee(
    taskId: string,
    userId: string
): Promise<boolean> {
    const [assignee] = await db
        .select({ userId: taskAssigneeTable.userId })
        .from(taskAssigneeTable)
        .where(
            and(
                eq(taskAssigneeTable.taskId, taskId),
                eq(taskAssigneeTable.userId, userId)
            )
        );

    return !!assignee;
}

export async function createTask(
    data: CreateTaskSchema & {
        submittedBy: Pick<User, "id" | "name">;
        projectId: string;
    }
) {
    const {
        startDate,
        title,
        description,
        status,
        submittedBy,
        dueDate,
        isUrgent,
        isBillable,
        additionalLinks,
        projectId,
        parentTaskId,
        assignees,
        startTime,
        endTime,
        estimatedHours,
        templateId,
    } = data;

    const [project] = await db
        .select({
            id: projectTable.id,
            title: projectTable.title,
            type: projectTable.type,
        })
        .from(projectTable)
        .where(eq(projectTable.id, projectId));

    if (!project) {
        throw new Error("Project doesn't exist!");
    }

    if (parentTaskId) {
        const [parentTask] = await db
            .select({ id: taskTable.id })
            .from(taskTable)
            .where(eq(taskTable.id, parentTaskId));

        if (!parentTask) {
            throw new Error("Parent task doesn't exist!");
        }
    }

    let newProjectMembersForNotification: string[] = [];

    const task = await db.transaction(async (trx) => {
        // Compute the canonical durationInHours up-front so we can store
        // the same value on the task row AND on any auto-created time entries.
        const hasSpecificTimes = startTime && endTime;
        let canonicalDurationHours: string;
        if (hasSpecificTimes) {
            const [startH, startM] = startTime.split(":").map(Number);
            const [endH, endM] = endTime.split(":").map(Number);
            const startMinutes = startH * 60 + startM;
            const endMinutes = endH * 60 + endM;
            canonicalDurationHours = ((endMinutes - startMinutes) / 60).toFixed(
                2
            );
        } else {
            canonicalDurationHours = (
                estimatedHours ?? DEFAULT_ESTIMATED_HOURS
            ).toFixed(2);
        }

        const [task] = await trx
            .insert(taskTable)
            .values({
                projectId,
                parentTaskId,
                startDate,
                dueDate,
                title,
                createdBy: submittedBy.id,
                description,
                status,
                isUrgent,
                isBillable,
                additionalLinks,
                startTime: startTime ?? undefined,
                endTime: endTime ?? undefined,
                estimatedHours: canonicalDurationHours,
            })
            .returning({
                id: taskTable.id,
            });

        if (assignees && assignees.length > 0) {
            const assigneeUsers = await trx
                .select({ id: users.id })
                .from(users)
                .where(inArray(users.id, assignees));

            if (assigneeUsers.length !== assignees.length) {
                throw new Error("One or more assignees don't exist!");
            }

            const assigneeTaskData: NewTaskAssignee[] = assigneeUsers.map(
                (user) => {
                    return {
                        taskId: task.id,
                        userId: user.id,
                    };
                }
            );

            await trx.insert(taskAssigneeTable).values(assigneeTaskData);

            // Check which assignees don't have project access
            const existingAccess = await trx
                .select({ userId: projectAccessTable.userId })
                .from(projectAccessTable)
                .where(
                    and(
                        eq(projectAccessTable.projectId, projectId),
                        inArray(projectAccessTable.userId, assignees)
                    )
                );

            const existingUserIds = new Set(
                existingAccess.map((a) => a.userId)
            );

            newProjectMembersForNotification = assignees.filter(
                (userId) => !existingUserIds.has(userId)
            );

            // Add new project members with TEAM access
            if (newProjectMembersForNotification.length > 0) {
                const projectAccessData: NewProjectAccess[] =
                    newProjectMembersForNotification.map((userId) => ({
                        projectId,
                        userId,
                        accessType: PROJECT_ACCESS_TYPES.EXTERNAL,
                        bHours: "0",
                        nbHours: "0",
                    }));

                await trx.insert(projectAccessTable).values(projectAccessData);
            }

            // Auto-create time entries for ALL assignees, sharing the
            // canonical duration with the task row.
            const timeEntryCategory =
                project.type === "retainer" ? "retainers" : "projects";

            const taskIsBillable = isBillable ?? true;
            const timeEntriesData: NewTimeEntry[] = assignees.map((userId) => ({
                title,
                type: taskIsBillable
                    ? TIME_ENTRY_TYPES.BILLED_TASK
                    : TIME_ENTRY_TYPES.UNBILLED_TASK,
                userId,
                createdBy: submittedBy.id,
                projectId,
                taskId: task.id,
                date: startDate,
                startTime: hasSpecificTimes ? startTime : null,
                endTime: hasSpecificTimes ? endTime : null,
                durationInHours: canonicalDurationHours,
                category: timeEntryCategory as "projects" | "retainers",
                hourlyRate: "0",
                isHighPriority: isUrgent ?? false,
                isUnscheduled: !hasSpecificTimes,
            }));

            await trx.insert(timeEntryTable).values(timeEntriesData);
        }

        // Create subtasks from template subtask definitions
        if (templateId) {
            const templateSubtasks = await trx
                .select({
                    id: taskTemplateSubtaskTable.id,
                    title: taskTemplateSubtaskTable.title,
                    description: taskTemplateSubtaskTable.description,
                    isUrgent: taskTemplateSubtaskTable.isUrgent,
                    isBillable: taskTemplateSubtaskTable.isBillable,
                    startDate: taskTemplateSubtaskTable.startDate,
                    dueDate: taskTemplateSubtaskTable.dueDate,
                    startTime: taskTemplateSubtaskTable.startTime,
                    endTime: taskTemplateSubtaskTable.endTime,
                    estimatedHours: taskTemplateSubtaskTable.estimatedHours,
                    additionalLinks: taskTemplateSubtaskTable.additionalLinks,
                })
                .from(taskTemplateSubtaskTable)
                .where(
                    and(
                        eq(taskTemplateSubtaskTable.templateId, templateId),
                        eq(taskTemplateSubtaskTable.isDeleted, false)
                    )
                )
                .orderBy(asc(taskTemplateSubtaskTable.sortOrder));

            if (templateSubtasks.length > 0) {
                // Fetch assignees for all template subtasks
                const subtaskIds = templateSubtasks.map((s) => s.id);
                const subtaskAssigneesData = await trx
                    .select({
                        subtaskId: taskTemplateSubtaskAssigneeTable.subtaskId,
                        userId: taskTemplateSubtaskAssigneeTable.userId,
                    })
                    .from(taskTemplateSubtaskAssigneeTable)
                    .where(
                        inArray(
                            taskTemplateSubtaskAssigneeTable.subtaskId,
                            subtaskIds
                        )
                    );

                const assigneesBySubtaskId = new Map<string, string[]>();
                for (const a of subtaskAssigneesData) {
                    const list = assigneesBySubtaskId.get(a.subtaskId) ?? [];
                    list.push(a.userId);
                    assigneesBySubtaskId.set(a.subtaskId, list);
                }

                // Determine category based on project type
                const timeEntryCategory =
                    project.type === PROJECT_TYPE.RETAINER
                        ? TIME_ENTRY_CATEGORIES.RETAINERS
                        : TIME_ENTRY_CATEGORIES.PROJECTS;
                // Batch-validate all unique assignee IDs and project access upfront
                const allSubtaskAssigneeIds = [
                    ...new Set(
                        templateSubtasks.flatMap(
                            (s) => assigneesBySubtaskId.get(s.id) ?? []
                        )
                    ),
                ];

                const validUserIds = new Set<string>();
                const usersWithProjectAccess = new Set<string>();

                if (allSubtaskAssigneeIds.length > 0) {
                    const [existingUsers, existingAccess] = await Promise.all([
                        trx
                            .select({ id: users.id })
                            .from(users)
                            .where(inArray(users.id, allSubtaskAssigneeIds)),
                        trx
                            .select({
                                userId: projectAccessTable.userId,
                            })
                            .from(projectAccessTable)
                            .where(
                                and(
                                    eq(projectAccessTable.projectId, projectId),
                                    inArray(
                                        projectAccessTable.userId,
                                        allSubtaskAssigneeIds
                                    )
                                )
                            ),
                    ]);

                    for (const u of existingUsers) validUserIds.add(u.id);
                    for (const a of existingAccess)
                        usersWithProjectAccess.add(a.userId);
                }

                for (const tmplSubtask of templateSubtasks) {
                    const subtaskAssignees =
                        assigneesBySubtaskId.get(tmplSubtask.id) ?? [];

                    // Canonical duration: same value goes into the subtask row
                    // and any auto-created time entries.
                    const subtaskHasSpecificTimes =
                        tmplSubtask.startTime && tmplSubtask.endTime;
                    let subtaskDuration: string;
                    if (subtaskHasSpecificTimes) {
                        const [sH, sM] = tmplSubtask
                            .startTime!.split(":")
                            .map(Number);
                        const [eH, eM] = tmplSubtask
                            .endTime!.split(":")
                            .map(Number);
                        const sMinutes = sH * 60 + sM;
                        const eMinutes = eH * 60 + eM;
                        subtaskDuration = ((eMinutes - sMinutes) / 60).toFixed(
                            2
                        );
                    } else {
                        // Guard against corrupt template estimatedHours that
                        // would otherwise insert "NaN" into numeric(5,2).
                        const parsedTmpl = tmplSubtask.estimatedHours
                            ? parseFloat(tmplSubtask.estimatedHours)
                            : DEFAULT_ESTIMATED_HOURS;
                        subtaskDuration = (
                            Number.isNaN(parsedTmpl)
                                ? DEFAULT_ESTIMATED_HOURS
                                : parsedTmpl
                        ).toFixed(2);
                    }

                    const [newSubtask] = await trx
                        .insert(taskTable)
                        .values({
                            projectId,
                            parentTaskId: task.id,
                            startDate: tmplSubtask.startDate ?? startDate,
                            dueDate: tmplSubtask.dueDate ?? dueDate,
                            startTime: tmplSubtask.startTime ?? undefined,
                            endTime: tmplSubtask.endTime ?? undefined,
                            title: tmplSubtask.title,
                            createdBy: submittedBy.id,
                            description: tmplSubtask.description,
                            status: TASK_STATUS.NEW,
                            isUrgent: tmplSubtask.isUrgent,
                            isBillable: tmplSubtask.isBillable,
                            additionalLinks: tmplSubtask.additionalLinks,
                            estimatedHours: subtaskDuration,
                        })
                        .returning({ id: taskTable.id });

                    if (subtaskAssignees.length > 0) {
                        const validAssigneeIds = subtaskAssignees.filter((id) =>
                            validUserIds.has(id)
                        );

                        const droppedCount =
                            subtaskAssignees.length - validAssigneeIds.length;
                        if (droppedCount > 0) {
                            console.warn(
                                `Subtask "${tmplSubtask.title}": ${droppedCount} assignee(s) dropped (user not found)`
                            );
                        }

                        if (validAssigneeIds.length > 0) {
                            const subtaskAssigneeData: NewTaskAssignee[] =
                                validAssigneeIds.map((userId) => ({
                                    taskId: newSubtask.id,
                                    userId,
                                }));

                            await trx
                                .insert(taskAssigneeTable)
                                .values(subtaskAssigneeData);

                            // Grant project access to new assignees
                            const newProjectMembers = validAssigneeIds.filter(
                                (uid) => !usersWithProjectAccess.has(uid)
                            );

                            if (newProjectMembers.length > 0) {
                                const projectAccessData: NewProjectAccess[] =
                                    newProjectMembers.map((userId) => ({
                                        projectId,
                                        userId,
                                        accessType:
                                            PROJECT_ACCESS_TYPES.EXTERNAL,
                                        bHours: "0",
                                        nbHours: "0",
                                    }));

                                await trx
                                    .insert(projectAccessTable)
                                    .values(projectAccessData);

                                for (const uid of newProjectMembers) {
                                    usersWithProjectAccess.add(uid);
                                }
                            }

                            const subtaskTimeEntries: NewTimeEntry[] =
                                validAssigneeIds.map((userId) => ({
                                    title: tmplSubtask.title,
                                    type: tmplSubtask.isBillable
                                        ? TIME_ENTRY_TYPES.BILLED_TASK
                                        : TIME_ENTRY_TYPES.UNBILLED_TASK,
                                    userId,
                                    createdBy: submittedBy.id,
                                    projectId,
                                    taskId: newSubtask.id,
                                    date: tmplSubtask.startDate ?? startDate,
                                    startTime: subtaskHasSpecificTimes
                                        ? tmplSubtask.startTime!
                                        : null,
                                    endTime: subtaskHasSpecificTimes
                                        ? tmplSubtask.endTime!
                                        : null,
                                    durationInHours: subtaskDuration,
                                    category: timeEntryCategory,
                                    hourlyRate: "0",
                                    isHighPriority:
                                        tmplSubtask.isUrgent ?? false,
                                    isUnscheduled: !subtaskHasSpecificTimes,
                                }));

                            await trx
                                .insert(timeEntryTable)
                                .values(subtaskTimeEntries);
                        }
                    }
                }
            }
        }

        return task;
    });

    // Notifications moved outside transaction to avoid rollback on notification failure
    if (newProjectMembersForNotification.length > 0) {
        await notificationService.sendToUsers(
            newProjectMembersForNotification,
            {
                type: NOTIFICATION_TYPES.PROJECTS.TEAM_MEMBER_ADDED,
                title: "Added to Project",
                description: `You have been added to project "${project.title}" as a team member`,
                link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${projectId}`,
                priority: isUrgent ? "urgent" : "high",
            }
        );
    }

    if (assignees && assignees.length > 0) {
        await notificationService.sendToUsers(assignees, {
            type: NOTIFICATION_TYPES.TASKS.TASK_ASSIGNED,
            title: "Task Assigned to You",
            description: `${submittedBy.name ?? "User"} has assigned you the task "${title}" on project "${project.title}"`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${projectId}`,
            priority: isUrgent ? "urgent" : "medium",
        });
    }

    return task;
}

export async function getTasksByProjectId(
    params: ApiParams,
    { projectId, userId }: { projectId: string; userId?: string }
) {
    const { sort, search, filter } = params;

    // If userId is provided (External user), we need to filter tasks by assignee
    const needsAssigneeJoin = !!userId;

    const query = db
        .select(getTaskSelect())
        .from(taskTable)
        .innerJoin(users, eq(taskTable.createdBy, users.id));

    // Join with task assignees if we need to filter by user
    if (needsAssigneeJoin) {
        query.innerJoin(
            taskAssigneeTable,
            eq(taskTable.id, taskAssigneeTable.taskId)
        );
    }

    // Apply pagination only if limit > 0 (use limit=0 to get all results for kanban)
    if (params.limit && params.limit > 0) {
        query.limit(params.limit).offset(params.offset);
    }

    let defaultWhere = and(
        eq(taskTable.isDeleted, false),
        eq(taskTable.projectId, projectId),
        isNull(taskTable.parentTaskId)
    );

    // Filter by assignee if userId is provided (External users only see their assigned tasks)
    if (userId) {
        defaultWhere = and(
            defaultWhere,
            eq(taskAssigneeTable.userId, userId)
        ) as SQL<unknown>;
    }

    // build search query
    const searchWhere = buildSearchQuery({
        table: taskTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const filterWhere = buildFilterQuery({
        table: taskTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: taskTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    const dueDateOrdering = sql`
        COALESCE(${taskTable.dueDate}, '9999-12-31'::timestamp)
    `;

    if (sortingQuery) {
        query.orderBy(
            sortingQuery,
            desc(taskTable.isUrgent),
            dueDateOrdering,
            asc(taskTable.createdAt)
        );
    } else {
        query.orderBy(
            desc(taskTable.isUrgent),
            dueDateOrdering,
            asc(taskTable.createdAt)
        );
    }

    const tasks = await query.where(defaultWhere);

    const result: Task[] = [];

    for (const task of tasks) {
        const assignees = await db
            .select(getTaskAssigneeSelect())
            .from(taskAssigneeTable)
            .innerJoin(users, eq(users.id, taskAssigneeTable.userId))
            .where(eq(taskAssigneeTable.taskId, task.id));

        result.push({ ...task, assignees: assignees });
    }

    // For count query, we need to include the join if filtering by userId
    let totalItemsCount: number;
    if (userId) {
        const countQuery = db
            .select({ count: count(taskTable.id) })
            .from(taskTable)
            .innerJoin(
                taskAssigneeTable,
                eq(taskTable.id, taskAssigneeTable.taskId)
            )
            .where(defaultWhere);

        const [countResult] = await countQuery;
        totalItemsCount = countResult?.count ?? 0;
    } else {
        totalItemsCount = await getTotalCount({
            table: taskTable,
            where: defaultWhere,
        });
    }

    return {
        tasks: result,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getTaskById(id: string) {
    const [task] = await db
        .select(getTaskSelect())
        .from(taskTable)
        .innerJoin(users, eq(taskTable.createdBy, users.id))
        .where(and(eq(taskTable.id, id), eq(taskTable.isDeleted, false)));

    if (!task) {
        return null;
    }

    // Fetch main task assignees
    const assignees = await db
        .select(getTaskAssigneeSelect())
        .from(taskAssigneeTable)
        .innerJoin(users, eq(users.id, taskAssigneeTable.userId))
        .where(eq(taskAssigneeTable.taskId, task.id));

    // Fetch direct subtasks (1-level deep only)
    const subtasks = await db
        .select(getTaskSelect())
        .from(taskTable)
        .innerJoin(users, eq(taskTable.createdBy, users.id))
        .where(
            and(
                eq(taskTable.parentTaskId, task.id),
                eq(taskTable.isDeleted, false)
            )
        );

    // Fetch assignees for all subtasks
    const subtasksWithAssignees = await Promise.all(
        subtasks.map(async (subtask) => {
            const subtaskAssignees = await db
                .select(getTaskAssigneeSelect())
                .from(taskAssigneeTable)
                .innerJoin(users, eq(users.id, taskAssigneeTable.userId))
                .where(eq(taskAssigneeTable.taskId, subtask.id));

            return { ...subtask, assignees: subtaskAssignees };
        })
    );

    const result = { ...task, assignees, subtasks: subtasksWithAssignees };

    return result;
}

export async function updateTask(
    data: UpdateTaskSchema & { id: string; userId?: string }
) {
    const [existingTask] = await db
        .select({
            id: taskTable.id,
            projectId: taskTable.projectId,
            isUrgent: taskTable.isUrgent,
            isBillable: taskTable.isBillable,
            title: taskTable.title,
            status: taskTable.status,
            startDate: taskTable.startDate,
            dueDate: taskTable.dueDate,
            startTime: taskTable.startTime,
            endTime: taskTable.endTime,
            estimatedHours: taskTable.estimatedHours,
        })
        .from(taskTable)
        .where(and(eq(taskTable.id, data.id), eq(taskTable.isDeleted, false)));

    if (!existingTask) {
        throw new Error("Task not found!");
    }

    const {
        description,
        startDate,
        dueDate,
        status,
        title,
        additionalLinks,
        isUrgent,
        isBillable,
        assignees,
        userId,
        startTime,
        endTime,
        estimatedHours,
    } = data;

    // Track status change
    const statusFrom = existingTask.status;
    const statusTo = status;

    // Build taskData object with only provided fields (PATCH behavior)
    const taskData: Partial<NewTask> = {};

    if (description !== undefined) {
        taskData.description = description;
    }

    if (title !== undefined) {
        taskData.title = title;
    }

    if (status !== undefined) {
        taskData.status = status;
    }

    if (additionalLinks !== undefined) {
        taskData.additionalLinks = additionalLinks;
    }

    if (isUrgent !== undefined) {
        taskData.isUrgent = isUrgent;
    }

    if (isBillable !== undefined) {
        taskData.isBillable = isBillable;
    }

    if (startDate !== undefined) {
        taskData.startDate = startDate;
    }

    if (dueDate !== undefined) {
        taskData.dueDate = dueDate;
    }

    // Validate startDate <= dueDate when either is changed
    if (startDate !== undefined || dueDate !== undefined) {
        const effectiveStartDate =
            startDate !== undefined ? startDate : existingTask.startDate;
        const effectiveDueDate =
            dueDate !== undefined ? dueDate : existingTask.dueDate;

        if (
            effectiveStartDate &&
            effectiveDueDate &&
            effectiveStartDate > effectiveDueDate
        ) {
            throw new Error("Start date cannot be after the due date");
        }
    }

    // Handle scheduling fields for time manager integration
    if (startTime !== undefined) {
        taskData.startTime = startTime;
    }

    if (endTime !== undefined) {
        taskData.endTime = endTime;
    }

    if (estimatedHours !== undefined) {
        taskData.estimatedHours = estimatedHours?.toString() ?? null;
    }

    // Enforce paired time updates: if one time is being changed,
    // the effective pair (merged with DB) must both be set or both be null
    if (startTime !== undefined || endTime !== undefined) {
        const effectiveStartTime =
            startTime !== undefined ? startTime : existingTask.startTime;
        const effectiveEndTime =
            endTime !== undefined ? endTime : existingTask.endTime;

        const startIsNull =
            effectiveStartTime === null || effectiveStartTime === undefined;
        const endIsNull =
            effectiveEndTime === null || effectiveEndTime === undefined;

        if (startIsNull !== endIsNull) {
            throw new Error(
                "Both start time and end time must be set or cleared together"
            );
        }
    }

    // Get project details for notifications and time entry creation
    const [project] = await db
        .select({ title: projectTable.title, type: projectTable.type })
        .from(projectTable)
        .where(eq(projectTable.id, existingTask.projectId));

    if (!project) {
        throw new Error("Project not found!");
    }

    let newAssignees: string[] = [];
    let taskBecameUrgent = false;

    // Helper function to recursively close all subtasks
    const closeAllSubtasks = async (
        trx: Parameters<Parameters<typeof db.transaction>[0]>[0],
        parentTaskId: string,
        userId?: string
    ) => {
        // Find all direct subtasks
        const subtasks = await trx
            .select({
                id: taskTable.id,
                status: taskTable.status,
            })
            .from(taskTable)
            .where(
                and(
                    eq(taskTable.parentTaskId, parentTaskId),
                    eq(taskTable.isDeleted, false),
                    ne(taskTable.status, TASK_STATUS.CLOSED)
                )
            );

        // Close each subtask and recursively close its subtasks
        for (const subtask of subtasks) {
            const subtaskStatusFrom = subtask.status;
            const subtaskStatusTo = TASK_STATUS.CLOSED;

            // Update subtask status to CLOSED
            await trx
                .update(taskTable)
                .set({ status: TASK_STATUS.CLOSED })
                .where(eq(taskTable.id, subtask.id));

            // Log status change if userId is provided
            if (userId && subtaskStatusFrom !== subtaskStatusTo) {
                await trx.insert(taskLogsTable).values({
                    taskId: subtask.id,
                    statusFrom: subtaskStatusFrom,
                    statusTo: subtaskStatusTo,
                    changedBy: userId,
                });
            }

            // Recursively close all subtasks of this subtask
            await closeAllSubtasks(trx, subtask.id, userId);
        }
    };

    await db.transaction(async (trx) => {
        // Log status change if status has changed
        if (statusFrom && statusTo && statusFrom !== statusTo && userId) {
            await trx.insert(taskLogsTable).values({
                taskId: data.id,
                statusFrom,
                statusTo,
                changedBy: userId,
            });
        }

        // Update task fields if any
        if (Object.keys(taskData).length > 0) {
            await trx
                .update(taskTable)
                .set(taskData)
                .where(eq(taskTable.id, data.id));
        }

        // Sync isHighPriority on time entries when task urgency changes
        if (isUrgent !== undefined) {
            await trx
                .update(timeEntryTable)
                .set({ isHighPriority: isUrgent })
                .where(eq(timeEntryTable.taskId, data.id));
        }

        // Sync type on time entries when task billability changes
        if (isBillable !== undefined) {
            await trx
                .update(timeEntryTable)
                .set({
                    type: isBillable
                        ? TIME_ENTRY_TYPES.BILLED_TASK
                        : TIME_ENTRY_TYPES.UNBILLED_TASK,
                })
                .where(eq(timeEntryTable.taskId, data.id));
        }

        // Sync time entries when task date/time changes
        // task startDate -> time entry date
        // task startTime -> time entry startTime
        // task endTime -> time entry endTime
        if (
            startDate !== undefined ||
            startTime !== undefined ||
            endTime !== undefined
        ) {
            const timeEntryUpdateData: {
                date?: string;
                startTime?: string | null;
                endTime?: string | null;
                isUnscheduled?: boolean;
            } = {};

            // Sync date: task startDate -> time entry date
            if (startDate !== undefined) {
                timeEntryUpdateData.date = startDate;
            }

            // Sync times: task startTime/endTime -> time entry startTime/endTime
            // Task uses HH:MM format, time entry uses HH:MM:SS format
            if (startTime !== undefined) {
                timeEntryUpdateData.startTime = startTime
                    ? `${startTime}:00`
                    : null;
            }

            if (endTime !== undefined) {
                timeEntryUpdateData.endTime = endTime ? `${endTime}:00` : null;
            }

            // If times are set, mark the entry as scheduled
            if (startTime && endTime) {
                timeEntryUpdateData.isUnscheduled = false;
            }

            // If times are cleared, mark the entry as unscheduled
            if (startTime === null && endTime === null) {
                timeEntryUpdateData.isUnscheduled = true;
            }

            // Recalculate durationInHours when times change
            if (startTime !== undefined || endTime !== undefined) {
                if (startTime && endTime) {
                    const [startH, startM] = startTime.split(":").map(Number);
                    const [endH, endM] = endTime.split(":").map(Number);
                    const startMinutes = startH * 60 + startM;
                    const endMinutes = endH * 60 + endM;
                    (
                        timeEntryUpdateData as Record<string, unknown>
                    ).durationInHours = (
                        (endMinutes - startMinutes) /
                        60
                    ).toFixed(2);
                } else if (startTime === null && endTime === null) {
                    // estimatedHours is undefined when the caller only cleared
                    // the times (validator preserves "field omitted"). Fall
                    // back to the existing column value before defaulting, so
                    // we don't silently overwrite a meaningful estimate with
                    // DEFAULT_ESTIMATED_HOURS.
                    const fallbackHours = existingTask.estimatedHours
                        ? parseFloat(existingTask.estimatedHours)
                        : DEFAULT_ESTIMATED_HOURS;
                    (
                        timeEntryUpdateData as Record<string, unknown>
                    ).durationInHours = (
                        estimatedHours ?? fallbackHours
                    ).toFixed(2);
                }
            }

            // Only update if we have data
            if (Object.keys(timeEntryUpdateData).length > 0) {
                await trx
                    .update(timeEntryTable)
                    .set(timeEntryUpdateData)
                    .where(eq(timeEntryTable.taskId, data.id));
            }
        }

        // If task is being closed, close all subtasks recursively
        if (
            statusTo === TASK_STATUS.CLOSED &&
            statusFrom !== TASK_STATUS.CLOSED
        ) {
            await closeAllSubtasks(trx, data.id, userId);
        }

        // Handle assignee updates
        if (assignees !== undefined) {
            // Get current assignees
            const currentAssignees = await trx
                .select({ userId: taskAssigneeTable.userId })
                .from(taskAssigneeTable)
                .where(eq(taskAssigneeTable.taskId, data.id));

            const currentAssigneeIds = new Set(
                currentAssignees.map((a) => a.userId)
            );

            // Find new assignees (in new list but not in current)
            newAssignees = assignees.filter(
                (userId) => !currentAssigneeIds.has(userId)
            );

            // Find removed assignees (in current but not in new list)
            const removedAssignees = currentAssignees
                .map((a) => a.userId)
                .filter((userId) => !assignees.includes(userId));

            // Validate all new assignees exist
            if (newAssignees.length > 0) {
                const assigneeUsers = await trx
                    .select({ id: users.id })
                    .from(users)
                    .where(inArray(users.id, newAssignees));

                if (assigneeUsers.length !== newAssignees.length) {
                    throw new Error("One or more assignees don't exist!");
                }

                // Add new assignees to task
                const assigneeTaskData: NewTaskAssignee[] = assigneeUsers.map(
                    (user) => ({
                        taskId: data.id,
                        userId: user.id,
                    })
                );

                await trx.insert(taskAssigneeTable).values(assigneeTaskData);

                // Check which new assignees don't have project access
                const existingAccess = await trx
                    .select({ userId: projectAccessTable.userId })
                    .from(projectAccessTable)
                    .where(
                        and(
                            eq(
                                projectAccessTable.projectId,
                                existingTask.projectId
                            ),
                            inArray(projectAccessTable.userId, newAssignees)
                        )
                    );

                const existingUserIds = new Set(
                    existingAccess.map((a) => a.userId)
                );

                const newProjectMembers = newAssignees.filter(
                    (userId) => !existingUserIds.has(userId)
                );

                // Add new project members with TEAM access
                if (newProjectMembers.length > 0) {
                    const projectAccessData: NewProjectAccess[] =
                        newProjectMembers.map((userId) => ({
                            projectId: existingTask.projectId,
                            userId,
                            accessType: PROJECT_ACCESS_TYPES.EXTERNAL,
                            bHours: "0",
                            nbHours: "0",
                        }));

                    await trx
                        .insert(projectAccessTable)
                        .values(projectAccessData);

                    await notificationService.sendToUsers(newProjectMembers, {
                        type: NOTIFICATION_TYPES.PROJECTS.TEAM_MEMBER_ADDED,
                        title: "Added to Project",
                        description: `You have been added to project "${project.title}" as a team member`,
                        link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${existingTask.projectId}`,
                        priority: "high",
                    });
                }

                // Create time entries for new assignees
                const taskStartTime =
                    startTime !== undefined
                        ? startTime
                        : existingTask.startTime;
                const taskEndTime =
                    endTime !== undefined ? endTime : existingTask.endTime;
                const taskStartDate =
                    startDate !== undefined
                        ? startDate
                        : existingTask.startDate;
                const taskEstimatedHours =
                    estimatedHours !== undefined
                        ? estimatedHours
                        : existingTask.estimatedHours
                          ? parseFloat(existingTask.estimatedHours)
                          : null;

                const hasSpecificTimes = taskStartTime && taskEndTime;

                let durationInHours: string;
                if (hasSpecificTimes) {
                    const [startH, startM] = taskStartTime
                        .split(":")
                        .map(Number);
                    const [endH, endM] = taskEndTime.split(":").map(Number);
                    const startMinutes = startH * 60 + startM;
                    const endMinutes = endH * 60 + endM;
                    durationInHours = (
                        (endMinutes - startMinutes) /
                        60
                    ).toFixed(2);
                } else {
                    durationInHours = (
                        taskEstimatedHours ?? DEFAULT_ESTIMATED_HOURS
                    ).toFixed(2);
                }

                const timeEntryCategory =
                    project.type === "retainer" ? "retainers" : "projects";

                const effectiveIsBillable =
                    isBillable ?? existingTask.isBillable ?? true;
                const timeEntriesData: NewTimeEntry[] = newAssignees.map(
                    (userId) => ({
                        title: title ?? existingTask.title,
                        type: effectiveIsBillable
                            ? TIME_ENTRY_TYPES.BILLED_TASK
                            : TIME_ENTRY_TYPES.UNBILLED_TASK,
                        userId,
                        createdBy: data.userId ?? userId,
                        projectId: existingTask.projectId,
                        taskId: data.id,
                        date: taskStartDate,
                        startTime: hasSpecificTimes ? taskStartTime : null,
                        endTime: hasSpecificTimes ? taskEndTime : null,
                        durationInHours,
                        category: timeEntryCategory as "projects" | "retainers",
                        hourlyRate: "0",
                        isHighPriority:
                            isUrgent ?? existingTask.isUrgent ?? false,
                        isUnscheduled: !hasSpecificTimes,
                    })
                );

                await trx.insert(timeEntryTable).values(timeEntriesData);
            }

            // Remove assignees from task and cancel their time entries
            if (removedAssignees.length > 0) {
                await trx
                    .delete(taskAssigneeTable)
                    .where(
                        and(
                            eq(taskAssigneeTable.taskId, data.id),
                            inArray(taskAssigneeTable.userId, removedAssignees)
                        )
                    );

                // Soft delete time entries for removed assignees
                await trx
                    .update(timeEntryTable)
                    .set({ isDeleted: true })
                    .where(
                        and(
                            eq(timeEntryTable.taskId, data.id),
                            inArray(timeEntryTable.userId, removedAssignees)
                        )
                    );
            }
        }

        // Check if task became urgent
        taskBecameUrgent = !existingTask.isUrgent && isUrgent === true;
    });

    // Notify new assignees about task assignment
    if (newAssignees.length > 0) {
        await notificationService.sendToUsers(newAssignees, {
            type: NOTIFICATION_TYPES.TASKS.TASK_ASSIGNED,
            title: "Task Assigned to You",
            description: `You have been assigned to the task "${title ?? existingTask.title}" on project "${project.title}"`,
            link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${existingTask.projectId}`,
            priority: isUrgent ? "urgent" : "medium",
        });
    }

    // If task became urgent, notify all current assignees
    if (taskBecameUrgent) {
        const allAssignees = await db
            .select({ userId: taskAssigneeTable.userId })
            .from(taskAssigneeTable)
            .where(eq(taskAssigneeTable.taskId, data.id));

        const allAssigneeIds = allAssignees.map((a) => a.userId);

        if (allAssigneeIds.length > 0) {
            await notificationService.sendToUsers(allAssigneeIds, {
                type: NOTIFICATION_TYPES.TASKS.TASK_ASSIGNED,
                title: "Task Marked as Urgent",
                description: `The task "${title ?? existingTask.title}" on project "${project.title}" has been marked as urgent`,
                link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${existingTask.projectId}`,
                priority: "urgent",
            });
        }
    }

    return { id: data.id };
}

type Data = { userId: string; projectId: string };

export async function getUserProjectTasks(
    params: ApiParams,
    { userId, projectId }: Data
) {
    const { sort, search, filter } = params;

    let defaultWhere = and(
        eq(taskTable.projectId, projectId),
        eq(taskTable.isDeleted, false),
        ne(taskTable.status, TASK_STATUS.CLOSED),
        or(
            eq(taskTable.createdBy, userId),
            eq(taskAssigneeTable.userId, userId)
        )
    );

    const query = db
        .select(getTaskSelect())
        .from(taskTable)
        .innerJoin(users, eq(taskTable.createdBy, users.id))
        .leftJoin(
            taskAssigneeTable,
            eq(taskTable.id, taskAssigneeTable.taskId)
        );

    // build search query
    const searchWhere = buildSearchQuery({
        table: taskTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    // If there's a search filter, combine with AND
    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const filterWhere = buildFilterQuery({
        table: taskTable,
        filter,
        filterColumns: ALLOWED_FILTER_COLUMNS,
    });

    if (filterWhere) {
        defaultWhere = and(defaultWhere, filterWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: taskTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const tasks = await query
        .where(defaultWhere)
        .groupBy(taskTable.id, users.id, users.name);

    const [{ totalItemsCount }] = await db
        .select({ totalItemsCount: countDistinct(taskTable.id) })
        .from(taskTable)
        .leftJoin(taskAssigneeTable, eq(taskTable.id, taskAssigneeTable.taskId))
        .where(defaultWhere);

    return {
        tasks,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getUserTasksForTimeManager({
    userId,
    startDate,
    dueDatePeriod,
}: {
    userId: string;
    startDate?: string;
    dueDatePeriod?:
        | "this-week"
        | "this-month"
        | "next-month"
        | "overdue"
        | "this-year";
}) {
    const conditions: SQL<unknown>[] = [
        eq(taskTable.isDeleted, false),
        eq(projectTable.isDeleted, false),
        ne(taskTable.status, TASK_STATUS.CLOSED),
        eq(taskAssigneeTable.userId, userId),
    ];

    // Apply only one filter at a time: dueDatePeriod takes precedence over startDate
    if (dueDatePeriod) {
        // Filter by due date period
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const today = now.toISOString().split("T")[0];

        switch (dueDatePeriod) {
            case "this-week": {
                // Get start of week (Sunday) and end of week (Saturday)
                const dayOfWeek = now.getDay();
                const weekStart = new Date(now);
                weekStart.setDate(now.getDate() - dayOfWeek);
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                weekEnd.setHours(23, 59, 59, 999);

                conditions.push(
                    and(
                        sql`${taskTable.dueDate} IS NOT NULL`,
                        sql`DATE(${taskTable.dueDate}) >= DATE(${weekStart.toISOString().split("T")[0]})`,
                        sql`DATE(${taskTable.dueDate}) <= DATE(${weekEnd.toISOString().split("T")[0]})`
                    ) as SQL<unknown>
                );
                break;
            }
            case "this-month": {
                const monthStart = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    1
                );
                const monthEnd = new Date(
                    now.getFullYear(),
                    now.getMonth() + 1,
                    0
                );
                monthEnd.setHours(23, 59, 59, 999);

                conditions.push(
                    and(
                        sql`${taskTable.dueDate} IS NOT NULL`,
                        sql`DATE(${taskTable.dueDate}) >= DATE(${monthStart.toISOString().split("T")[0]})`,
                        sql`DATE(${taskTable.dueDate}) <= DATE(${monthEnd.toISOString().split("T")[0]})`
                    ) as SQL<unknown>
                );
                break;
            }
            case "next-month": {
                const nextMonth = new Date(
                    now.getFullYear(),
                    now.getMonth() + 1,
                    1
                );
                const nextMonthEnd = new Date(
                    now.getFullYear(),
                    now.getMonth() + 2,
                    0
                );
                nextMonthEnd.setHours(23, 59, 59, 999);

                conditions.push(
                    and(
                        sql`${taskTable.dueDate} IS NOT NULL`,
                        sql`DATE(${taskTable.dueDate}) >= DATE(${nextMonth.toISOString().split("T")[0]})`,
                        sql`DATE(${taskTable.dueDate}) <= DATE(${nextMonthEnd.toISOString().split("T")[0]})`
                    ) as SQL<unknown>
                );
                break;
            }
            case "overdue": {
                conditions.push(
                    and(
                        sql`${taskTable.dueDate} IS NOT NULL`,
                        sql`DATE(${taskTable.dueDate}) < DATE(${today})`
                    ) as SQL<unknown>
                );
                break;
            }
            case "this-year": {
                const currentYear = now.getFullYear();
                conditions.push(
                    and(
                        sql`${taskTable.dueDate} IS NOT NULL`,
                        sql`EXTRACT(YEAR FROM ${taskTable.dueDate}::date) = ${currentYear}`
                    ) as SQL<unknown>
                );
                break;
            }
        }
    } else if (startDate) {
        // Day view: tasks due on the requested day.
        conditions.push(
            and(
                sql`${taskTable.dueDate} IS NOT NULL`,
                sql`DATE(${taskTable.dueDate}) = DATE(${startDate})`
            ) as SQL<unknown>
        );
    }

    // Get all tasks assigned to or created by the user
    const allTasks = await db
        .select(getTaskSelect())
        .from(taskTable)
        .innerJoin(users, eq(taskTable.createdBy, users.id))
        .innerJoin(projectTable, eq(taskTable.projectId, projectTable.id))
        .leftJoin(taskAssigneeTable, eq(taskTable.id, taskAssigneeTable.taskId))
        .where(and(...conditions))
        .orderBy(desc(taskTable.isUrgent), asc(taskTable.dueDate));

    const result: Task[] = [];

    for (const task of allTasks) {
        const assignees = await db
            .select(getTaskAssigneeSelect())
            .from(taskAssigneeTable)
            .innerJoin(users, eq(taskAssigneeTable.userId, users.id))
            .where(eq(taskAssigneeTable.taskId, task.id));

        result.push({ ...task, assignees });
    }

    // Return all tasks (both scheduled and unscheduled)
    return result;
}

/**
 * Soft delete a task (set isDeleted = true)
 * Only Admin users or the task creator can delete
 */
export async function deleteTask(taskId: string) {
    const [existingTask] = await db
        .select({
            id: taskTable.id,
            createdBy: taskTable.createdBy,
            title: taskTable.title,
            projectId: taskTable.projectId,
        })
        .from(taskTable)
        .where(and(eq(taskTable.id, taskId), eq(taskTable.isDeleted, false)));

    if (!existingTask) {
        throw new Error("Task not found!");
    }

    // Soft delete the task
    await db
        .update(taskTable)
        .set({ isDeleted: true })
        .where(eq(taskTable.id, taskId));

    // Also soft delete any associated time entries
    await db
        .update(timeEntryTable)
        .set({ isDeleted: true })
        .where(eq(timeEntryTable.taskId, taskId));

    return { id: taskId };
}

/**
 * Duplicate a task (and optionally its subtasks)
 */
export async function duplicateTask({
    taskId,
    includeSubtasks,
    submittedBy,
}: {
    taskId: string;
    includeSubtasks: boolean;
    submittedBy: Pick<User, "id" | "name">;
}) {
    const originalTask = await getTaskById(taskId);

    if (!originalTask) {
        throw new Error("Task not found!");
    }

    // Build createTask payload from the original task
    const startDate = originalTask.startDate;
    const dueDate = originalTask.dueDate ?? startDate;

    const newTaskData = {
        title: `Copy of ${originalTask.title}`,
        description: originalTask.description ?? undefined,
        startDate,
        dueDate,
        status: TASK_STATUS.NEW,
        isUrgent: originalTask.isUrgent ?? false,
        isBillable: originalTask.isBillable ?? true,
        additionalLinks: originalTask.additionalLinks ?? undefined,
        parentTaskId: originalTask.parentTaskId ?? undefined,
        startTime: originalTask.startTime ?? undefined,
        endTime: originalTask.endTime ?? undefined,
        estimatedHours: originalTask.estimatedHours
            ? parseFloat(originalTask.estimatedHours)
            : null,
        assignees: originalTask.assignees?.map((a) => a.id) ?? [],
        projectId: originalTask.projectId,
        submittedBy,
    };

    const newTask = await createTask(newTaskData);

    // Duplicate subtasks if requested
    if (includeSubtasks && originalTask.subtasks?.length) {
        for (const subtask of originalTask.subtasks) {
            const subtaskStartDate = subtask.startDate;
            const subtaskDueDate = subtask.dueDate ?? subtaskStartDate;

            await createTask({
                title: `Copy of ${subtask.title}`,
                description: subtask.description ?? undefined,
                startDate: subtaskStartDate as string,
                dueDate: subtaskDueDate as string,
                status: TASK_STATUS.NEW,
                isUrgent: subtask.isUrgent ?? false,
                isBillable: subtask.isBillable ?? true,
                additionalLinks: subtask.additionalLinks ?? undefined,
                parentTaskId: newTask.id,
                startTime: subtask.startTime ?? undefined,
                endTime: subtask.endTime ?? undefined,
                estimatedHours: subtask.estimatedHours
                    ? parseFloat(subtask.estimatedHours)
                    : null,
                assignees: subtask.assignees?.map((a) => a.id) ?? [],
                projectId: originalTask.projectId,
                submittedBy,
            });
        }
    }

    return newTask;
}

/**
 * Check if a user is the creator of a task
 */
export async function isUserTaskCreator(
    taskId: string,
    userId: string
): Promise<boolean> {
    const [task] = await db
        .select({ createdBy: taskTable.createdBy })
        .from(taskTable)
        .where(eq(taskTable.id, taskId));

    return task?.createdBy === userId;
}

/**
 * Given a list of subtask IDs, returns only those that are valid:
 * - Exists and is not deleted
 * - Has a parentTaskId (is actually a subtask)
 * - All ancestor tasks in the chain are not deleted
 * - The associated project is not deleted
 */
export async function getValidSubtaskIds(
    subtaskIds: string[]
): Promise<Set<string>> {
    if (subtaskIds.length === 0) return new Set();

    // 1. Fetch subtasks with basic conditions
    const subtasks = await db
        .select({
            id: taskTable.id,
            parentTaskId: taskTable.parentTaskId,
            projectId: taskTable.projectId,
        })
        .from(taskTable)
        .where(
            and(
                inArray(taskTable.id, subtaskIds),
                eq(taskTable.isDeleted, false),
                isNotNull(taskTable.parentTaskId)
            )
        );

    if (subtasks.length === 0) return new Set();

    // 2. Check projects are not deleted
    const projectIds = [...new Set(subtasks.map((s) => s.projectId))];
    const validProjects = await db
        .select({ id: projectTable.id })
        .from(projectTable)
        .where(
            and(
                inArray(projectTable.id, projectIds),
                eq(projectTable.isDeleted, false)
            )
        );
    const validProjectIds = new Set(validProjects.map((p) => p.id));

    // 3. Batch-fetch all ancestors level by level
    const ancestorCache = new Map<
        string,
        { isDeleted: boolean; parentTaskId: string | null }
    >();
    let idsToFetch = subtasks
        .map((s) => s.parentTaskId)
        .filter((id): id is string => id !== null);

    const MAX_ANCESTOR_DEPTH = 20;
    let depth = 0;

    while (idsToFetch.length > 0) {
        if (depth++ >= MAX_ANCESTOR_DEPTH) {
            throw new Error("Subtask hierarchy exceeds maximum allowed depth");
        }
        const unfetched = idsToFetch.filter((id) => !ancestorCache.has(id));
        if (unfetched.length === 0) break;

        const ancestors = await db
            .select({
                id: taskTable.id,
                parentTaskId: taskTable.parentTaskId,
                isDeleted: taskTable.isDeleted,
            })
            .from(taskTable)
            .where(inArray(taskTable.id, unfetched));

        const nextIds: string[] = [];
        for (const a of ancestors) {
            ancestorCache.set(a.id, {
                isDeleted: a.isDeleted,
                parentTaskId: a.parentTaskId,
            });
            if (a.parentTaskId && !ancestorCache.has(a.parentTaskId)) {
                nextIds.push(a.parentTaskId);
            }
        }

        idsToFetch = nextIds;
    }

    // 4. For each subtask, walk up the cached ancestor chain
    const validIds = new Set<string>();

    for (const subtask of subtasks) {
        // Check project
        if (!validProjectIds.has(subtask.projectId)) continue;

        // Walk up ancestors
        let isValid = true;
        let currentId = subtask.parentTaskId;

        while (currentId) {
            const ancestor = ancestorCache.get(currentId);
            if (!ancestor || ancestor.isDeleted) {
                isValid = false;
                break;
            }
            currentId = ancestor.parentTaskId;
        }

        if (isValid) validIds.add(subtask.id);
    }

    return validIds;
}

/**
 * Validates that all given subtask IDs are valid (exist, not deleted,
 * project not deleted, all ancestors not deleted). Throws on invalid.
 */
export async function validateSubtaskHierarchy(
    subtaskIds: string[]
): Promise<void> {
    if (subtaskIds.length === 0) return;

    const uniqueIds = [...new Set(subtaskIds)];
    const validIds = await getValidSubtaskIds(uniqueIds);

    if (validIds.size !== uniqueIds.length) {
        throw new Error(
            "One or more subtasks are invalid — they may be deleted, belong to a deleted project, or have deleted ancestor tasks!"
        );
    }
}

/**
 * Search subtasks (tasks where parentTaskId IS NOT NULL) across all projects.
 * Filters out deleted subtasks, subtasks with deleted ancestors, and subtasks
 * belonging to deleted projects.
 */
export async function searchSubtasks(query: string) {
    const parentTask = alias(taskTable, "parent_task");
    const trimmedQuery = query.trim();

    const select = {
        id: taskTable.id,
        name: taskTable.title,
        parentTaskId: taskTable.parentTaskId,
        parentTaskName: parentTask.title,
    };

    const baseWhere = and(
        eq(taskTable.isDeleted, false),
        isNotNull(taskTable.parentTaskId),
        eq(parentTask.isDeleted, false),
        eq(projectTable.isDeleted, false)
    );

    // parentTaskId is guaranteed non-null by the isNotNull filter
    const castResult = (
        rows: {
            id: string;
            name: string;
            parentTaskId: string | null;
            parentTaskName: string;
        }[]
    ) =>
        rows.map((r) => ({
            ...r,
            parentTaskId: r.parentTaskId as string,
        }));

    let rows;

    if (!trimmedQuery) {
        rows = await db
            .select(select)
            .from(taskTable)
            .innerJoin(parentTask, eq(taskTable.parentTaskId, parentTask.id))
            .innerJoin(projectTable, eq(taskTable.projectId, projectTable.id))
            .where(baseWhere)
            .orderBy(desc(taskTable.createdAt))
            .limit(20);
    } else {
        rows = await db
            .select(select)
            .from(taskTable)
            .innerJoin(parentTask, eq(taskTable.parentTaskId, parentTask.id))
            .innerJoin(projectTable, eq(taskTable.projectId, projectTable.id))
            .where(
                and(
                    baseWhere,
                    sql`(
                        to_tsvector('english', ${taskTable.title})
                        @@ plainto_tsquery('english', ${trimmedQuery})
                        OR ${taskTable.title} ILIKE ${"%" + trimmedQuery + "%"}
                    )`
                )
            )
            .limit(20);
    }

    if (rows.length === 0) return [];

    // Post-filter: check full ancestor hierarchy (beyond immediate parent)
    const validIds = await getValidSubtaskIds(rows.map((r) => r.id));
    return castResult(rows.filter((r) => validIds.has(r.id)));
}
