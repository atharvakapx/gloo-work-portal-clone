import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    taskAssigneeTable,
    taskTable,
    taskTemplateAssigneeTable,
    taskTemplateCategoryTable,
    taskTemplateSubtaskTable,
    taskTemplateTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewTaskTemplate,
    NewTaskTemplateAssignee,
    NewTaskTemplateSubtask,
} from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateTaskTemplateSchema,
    UpdateTaskTemplateSchema,
} from "@gloo-work-portal/validators/task-template";
import { SQL, and, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";
import { getValidSubtaskIds, validateSubtaskHierarchy } from "./task";

const ALLOWED_SORT_COLUMNS = ["name", "createdAt"];
const ALLOWED_SEARCH_COLUMNS = ["name"];

const createdByUser = alias(users, "created_by_user");

function getTaskTemplateSelect() {
    return {
        id: taskTemplateTable.id,
        name: taskTemplateTable.name,
        description: taskTemplateTable.description,
        estimatedHours: taskTemplateTable.estimatedHours,
        additionalLinks: taskTemplateTable.additionalLinks,
        parentTemplateId: taskTemplateTable.parentTemplateId,
        categoryId: taskTemplateTable.categoryId,
        clientId: taskTemplateTable.clientId,
        createdAt: taskTemplateTable.createdAt,
        category: {
            id: taskTemplateCategoryTable.id,
            name: taskTemplateCategoryTable.name,
        },
        client: {
            id: clientTable.id,
            name: clientTable.organizationName,
        },
        subtemplateCount: sql<number>`
            COALESCE(
                (SELECT COUNT(*)
                 FROM ${taskTemplateTable} AS subtemplates
                 WHERE subtemplates.parent_template_id = ${taskTemplateTable.id}
                 AND subtemplates.is_deleted = false),
                0
            )
        `.as("subtemplate_count"),
        createdBy: {
            id: createdByUser.id,
            name: createdByUser.name,
        },
    };
}

function getTaskTemplateAssigneeSelect() {
    return {
        id: users.id,
        name: users.name,
    };
}

export async function createTaskTemplate(
    data: CreateTaskTemplateSchema & { createdBy: string }
) {
    const {
        name,
        categoryId,
        clientId,
        parentTemplateId,
        description,
        estimatedHours,
        additionalLinks,
        assignees,
        subtaskIds,
        createdBy,
    } = data;

    // Validate category exists
    const [category] = await db
        .select({ id: taskTemplateCategoryTable.id })
        .from(taskTemplateCategoryTable)
        .where(
            and(
                eq(taskTemplateCategoryTable.id, categoryId),
                eq(taskTemplateCategoryTable.isDeleted, false)
            )
        );

    if (!category) {
        throw new Error("Task template category not found!");
    }

    // Validate client exists if provided
    if (clientId) {
        const [client] = await db
            .select({ id: clientTable.id })
            .from(clientTable)
            .where(eq(clientTable.id, clientId));

        if (!client) {
            throw new Error("Client not found!");
        }
    }

    // Validate parent template exists if provided
    if (parentTemplateId) {
        const [parentTemplate] = await db
            .select({ id: taskTemplateTable.id })
            .from(taskTemplateTable)
            .where(
                and(
                    eq(taskTemplateTable.id, parentTemplateId),
                    eq(taskTemplateTable.isDeleted, false)
                )
            );

        if (!parentTemplate) {
            throw new Error("Parent template not found!");
        }
    }

    // Validate subtask references (project + full ancestor hierarchy)
    if (subtaskIds && subtaskIds.length > 0) {
        await validateSubtaskHierarchy(subtaskIds);
    }

    const template = await db.transaction(async (trx) => {
        const templateData: NewTaskTemplate = {
            name,
            categoryId,
            clientId: clientId ?? undefined,
            parentTemplateId: parentTemplateId ?? undefined,
            description: description ?? undefined,
            estimatedHours: estimatedHours ?? undefined,
            additionalLinks,
            createdBy,
        };

        const [template] = await trx
            .insert(taskTemplateTable)
            .values(templateData)
            .returning({
                id: taskTemplateTable.id,
            });

        if (assignees && assignees.length > 0) {
            const assigneeUsers = await trx
                .select({ id: users.id })
                .from(users)
                .where(inArray(users.id, assignees));

            if (assigneeUsers.length !== assignees.length) {
                throw new Error("One or more assignees don't exist!");
            }

            const assigneeData: NewTaskTemplateAssignee[] = assigneeUsers.map(
                (user) => ({
                    templateId: template.id,
                    userId: user.id,
                })
            );

            await trx.insert(taskTemplateAssigneeTable).values(assigneeData);
        }

        // Insert subtask references (validation already done before the transaction)
        if (subtaskIds && subtaskIds.length > 0) {
            const subtaskData: NewTaskTemplateSubtask[] = subtaskIds.map(
                (taskId) => ({
                    templateId: template.id,
                    taskId,
                })
            );

            await trx.insert(taskTemplateSubtaskTable).values(subtaskData);
        }

        return template;
    });

    return template;
}

export async function getAllTaskTemplates(
    params: ApiParams,
    filters?: { categoryId?: string; clientId?: string }
) {
    const { sort, search } = params;

    const query = db
        .select(getTaskTemplateSelect())
        .from(taskTemplateTable)
        .innerJoin(
            taskTemplateCategoryTable,
            eq(taskTemplateTable.categoryId, taskTemplateCategoryTable.id)
        )
        .innerJoin(
            createdByUser,
            eq(taskTemplateTable.createdBy, createdByUser.id)
        )
        .leftJoin(clientTable, eq(taskTemplateTable.clientId, clientTable.id))
        .limit(params.limit)
        .offset(params.offset);

    // Only top-level templates (no parent)
    let defaultWhere: SQL<unknown> = and(
        eq(taskTemplateTable.isDeleted, false),
        isNull(taskTemplateTable.parentTemplateId)
    ) as SQL<unknown>;

    // Apply category filter
    if (filters?.categoryId) {
        defaultWhere = and(
            defaultWhere,
            eq(taskTemplateTable.categoryId, filters.categoryId)
        ) as SQL<unknown>;
    }

    // Apply client filter
    if (filters?.clientId) {
        defaultWhere = and(
            defaultWhere,
            eq(taskTemplateTable.clientId, filters.clientId)
        ) as SQL<unknown>;
    }

    const searchWhere = buildSearchQuery({
        table: taskTemplateTable,
        search,
        searchColumns: ALLOWED_SEARCH_COLUMNS,
    });

    if (searchWhere) {
        defaultWhere = and(defaultWhere, searchWhere) as SQL<unknown>;
    }

    const sortingQuery = buildSortQuery({
        table: taskTemplateTable,
        sort,
        sortColumns: ALLOWED_SORT_COLUMNS,
    });

    if (sortingQuery) {
        query.orderBy(sortingQuery);
    }

    const templates = await query.where(defaultWhere);

    // Transform null client to null object
    const transformedTemplates = templates.map((template) => ({
        ...template,
        client: template.client?.id ? template.client : null,
    }));

    const totalItemsCount = await getTotalCount({
        table: taskTemplateTable,
        where: defaultWhere,
    });

    return {
        taskTemplates: transformedTemplates,
        ...getPaginationMetadata({
            paginationParams: params,
            totalItemsCount,
        }),
    };
}

export async function getTaskTemplateById(id: string) {
    const [template] = await db
        .select(getTaskTemplateSelect())
        .from(taskTemplateTable)
        .innerJoin(
            taskTemplateCategoryTable,
            eq(taskTemplateTable.categoryId, taskTemplateCategoryTable.id)
        )
        .innerJoin(
            createdByUser,
            eq(taskTemplateTable.createdBy, createdByUser.id)
        )
        .leftJoin(clientTable, eq(taskTemplateTable.clientId, clientTable.id))
        .where(
            and(
                eq(taskTemplateTable.id, id),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    if (!template) {
        return null;
    }

    // Fetch assignees
    const assignees = await db
        .select(getTaskTemplateAssigneeSelect())
        .from(taskTemplateAssigneeTable)
        .innerJoin(users, eq(users.id, taskTemplateAssigneeTable.userId))
        .where(eq(taskTemplateAssigneeTable.templateId, template.id));

    // Fetch direct sub-templates (1-level deep)
    const subtemplates = await db
        .select(getTaskTemplateSelect())
        .from(taskTemplateTable)
        .innerJoin(
            taskTemplateCategoryTable,
            eq(taskTemplateTable.categoryId, taskTemplateCategoryTable.id)
        )
        .innerJoin(
            createdByUser,
            eq(taskTemplateTable.createdBy, createdByUser.id)
        )
        .leftJoin(clientTable, eq(taskTemplateTable.clientId, clientTable.id))
        .where(
            and(
                eq(taskTemplateTable.parentTemplateId, template.id),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    // Fetch assignees for all sub-templates in a single query
    const allSubtemplateIds = subtemplates.map((s) => s.id);
    const allSubtemplateAssignees =
        allSubtemplateIds.length > 0
            ? await db
                  .select({
                      ...getTaskTemplateAssigneeSelect(),
                      templateId: taskTemplateAssigneeTable.templateId,
                  })
                  .from(taskTemplateAssigneeTable)
                  .innerJoin(
                      users,
                      eq(users.id, taskTemplateAssigneeTable.userId)
                  )
                  .where(
                      inArray(
                          taskTemplateAssigneeTable.templateId,
                          allSubtemplateIds
                      )
                  )
            : [];

    // Group assignees by templateId
    const assigneesByTemplateId = new Map<
        string,
        { id: string; name: string }[]
    >();
    for (const assignee of allSubtemplateAssignees) {
        const list = assigneesByTemplateId.get(assignee.templateId) ?? [];
        list.push({ id: assignee.id, name: assignee.name ?? "" });
        assigneesByTemplateId.set(assignee.templateId, list);
    }

    const subtemplatesWithAssignees = subtemplates.map((subtemplate) => ({
        ...subtemplate,
        client: subtemplate.client?.id ? subtemplate.client : null,
        assignees: assigneesByTemplateId.get(subtemplate.id) ?? [],
    }));

    // Fetch subtask references from the junction table
    const parentTask = alias(taskTable, "parent_task");
    const subtaskRefs = await db
        .select({
            id: taskTable.id,
            title: taskTable.title,
            description: taskTable.description,
            estimatedHours: taskTable.estimatedHours,
            additionalLinks: taskTable.additionalLinks,
            parentTaskId: taskTable.parentTaskId,
            parentTaskName: parentTask.title,
        })
        .from(taskTemplateSubtaskTable)
        .innerJoin(taskTable, eq(taskTemplateSubtaskTable.taskId, taskTable.id))
        .innerJoin(parentTask, eq(taskTable.parentTaskId, parentTask.id))
        .where(
            and(
                eq(taskTemplateSubtaskTable.templateId, template.id),
                eq(taskTable.isDeleted, false),
                eq(parentTask.isDeleted, false)
            )
        );

    // Post-filter: check full ancestor hierarchy + project not deleted
    const validSubtaskIds =
        subtaskRefs.length > 0
            ? await getValidSubtaskIds(subtaskRefs.map((s) => s.id))
            : new Set<string>();
    const filteredSubtaskRefs = subtaskRefs.filter((s) =>
        validSubtaskIds.has(s.id)
    );

    // Fetch assignees for all valid referenced subtasks
    const subtaskRefIds = filteredSubtaskRefs.map((s) => s.id);
    const subtaskRefAssignees =
        subtaskRefIds.length > 0
            ? await db
                  .select({
                      taskId: taskAssigneeTable.taskId,
                      id: users.id,
                      name: users.name,
                  })
                  .from(taskAssigneeTable)
                  .innerJoin(users, eq(users.id, taskAssigneeTable.userId))
                  .where(inArray(taskAssigneeTable.taskId, subtaskRefIds))
            : [];

    const subtaskAssigneesByTaskId = new Map<
        string,
        { id: string; name: string }[]
    >();
    for (const a of subtaskRefAssignees) {
        const list = subtaskAssigneesByTaskId.get(a.taskId) ?? [];
        list.push({ id: a.id, name: a.name ?? "" });
        subtaskAssigneesByTaskId.set(a.taskId, list);
    }

    const subtasks = filteredSubtaskRefs.map((ref) => ({
        ...ref,
        parentTaskId: ref.parentTaskId as string,
        assignees: subtaskAssigneesByTaskId.get(ref.id) ?? [],
    }));

    return {
        ...template,
        client: template.client?.id ? template.client : null,
        assignees,
        subtemplates: subtemplatesWithAssignees,
        subtasks,
    };
}

export async function updateTaskTemplate(
    data: UpdateTaskTemplateSchema & { id: string }
) {
    const [existingTemplate] = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(
            and(
                eq(taskTemplateTable.id, data.id),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    if (!existingTemplate) {
        throw new Error("Task template not found!");
    }

    const {
        name,
        categoryId,
        clientId,
        parentTemplateId,
        description,
        estimatedHours,
        additionalLinks,
        assignees,
        subtaskIds,
    } = data;

    // Validate category if being changed
    if (categoryId !== undefined) {
        const [category] = await db
            .select({ id: taskTemplateCategoryTable.id })
            .from(taskTemplateCategoryTable)
            .where(
                and(
                    eq(taskTemplateCategoryTable.id, categoryId),
                    eq(taskTemplateCategoryTable.isDeleted, false)
                )
            );

        if (!category) {
            throw new Error("Task template category not found!");
        }
    }

    // Validate client if being changed
    if (clientId !== undefined && clientId !== null) {
        const [client] = await db
            .select({ id: clientTable.id })
            .from(clientTable)
            .where(eq(clientTable.id, clientId));

        if (!client) {
            throw new Error("Client not found!");
        }
    }

    // Validate parent template if being changed
    if (parentTemplateId !== undefined && parentTemplateId !== null) {
        if (parentTemplateId === data.id) {
            throw new Error("Template cannot be its own parent!");
        }

        const [parentTemplate] = await db
            .select({ id: taskTemplateTable.id })
            .from(taskTemplateTable)
            .where(
                and(
                    eq(taskTemplateTable.id, parentTemplateId),
                    eq(taskTemplateTable.isDeleted, false)
                )
            );

        if (!parentTemplate) {
            throw new Error("Parent template not found!");
        }
    }

    // Validate subtask references (project + full ancestor hierarchy)
    if (subtaskIds !== undefined && subtaskIds.length > 0) {
        await validateSubtaskHierarchy(subtaskIds);
    }

    await db.transaction(async (trx) => {
        // Build update object with only provided fields
        const templateData: Partial<NewTaskTemplate> = {};

        if (name !== undefined) {
            templateData.name = name;
        }

        if (categoryId !== undefined) {
            templateData.categoryId = categoryId;
        }

        if (clientId !== undefined) {
            templateData.clientId = clientId;
        }

        if (parentTemplateId !== undefined) {
            templateData.parentTemplateId = parentTemplateId;
        }

        if (description !== undefined) {
            templateData.description = description;
        }

        if (estimatedHours !== undefined) {
            templateData.estimatedHours = estimatedHours ?? null;
        }

        if (additionalLinks !== undefined) {
            templateData.additionalLinks = additionalLinks;
        }

        if (Object.keys(templateData).length > 0) {
            await trx
                .update(taskTemplateTable)
                .set(templateData)
                .where(eq(taskTemplateTable.id, data.id));
        }

        // Handle assignee updates
        if (assignees !== undefined) {
            // Remove all existing assignees
            await trx
                .delete(taskTemplateAssigneeTable)
                .where(eq(taskTemplateAssigneeTable.templateId, data.id));

            // Add new assignees
            if (assignees.length > 0) {
                const assigneeUsers = await trx
                    .select({ id: users.id })
                    .from(users)
                    .where(inArray(users.id, assignees));

                if (assigneeUsers.length !== assignees.length) {
                    throw new Error("One or more assignees don't exist!");
                }

                const assigneeData: NewTaskTemplateAssignee[] =
                    assigneeUsers.map((user) => ({
                        templateId: data.id,
                        userId: user.id,
                    }));

                await trx
                    .insert(taskTemplateAssigneeTable)
                    .values(assigneeData);
            }
        }

        // Handle subtask reference updates (full replacement)
        // (validation already done before the transaction)
        if (subtaskIds !== undefined) {
            // Remove all existing subtask references
            await trx
                .delete(taskTemplateSubtaskTable)
                .where(eq(taskTemplateSubtaskTable.templateId, data.id));

            // Add new subtask references
            if (subtaskIds.length > 0) {
                const subtaskData: NewTaskTemplateSubtask[] = subtaskIds.map(
                    (taskId) => ({
                        templateId: data.id,
                        taskId,
                    })
                );

                await trx.insert(taskTemplateSubtaskTable).values(subtaskData);
            }
        }
    });

    return { id: data.id };
}

export async function deleteTaskTemplate(id: string) {
    const [existingTemplate] = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(
            and(
                eq(taskTemplateTable.id, id),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    if (!existingTemplate) {
        throw new Error("Task template not found!");
    }

    // Collect all template IDs to delete (parent + children)
    const childTemplates = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(eq(taskTemplateTable.parentTemplateId, id));

    const allTemplateIds = [id, ...childTemplates.map((c) => c.id)];

    await db.transaction(async (trx) => {
        // Soft delete the template and all its children
        await trx
            .update(taskTemplateTable)
            .set({ isDeleted: true })
            .where(inArray(taskTemplateTable.id, allTemplateIds));

        // Clean up orphaned assignee rows
        await trx
            .delete(taskTemplateAssigneeTable)
            .where(
                inArray(taskTemplateAssigneeTable.templateId, allTemplateIds)
            );

        // Clean up subtask reference rows
        await trx
            .delete(taskTemplateSubtaskTable)
            .where(
                inArray(taskTemplateSubtaskTable.templateId, allTemplateIds)
            );
    });

    return { id };
}

export async function searchTaskTemplatesByName(query: string) {
    const trimmedQuery = query.trim();

    const select = {
        id: taskTemplateTable.id,
        name: taskTemplateTable.name,
        categoryName: taskTemplateCategoryTable.name,
    };

    // If query is empty, return first 20 templates
    if (!trimmedQuery) {
        return await db
            .select(select)
            .from(taskTemplateTable)
            .innerJoin(
                taskTemplateCategoryTable,
                eq(taskTemplateTable.categoryId, taskTemplateCategoryTable.id)
            )
            .where(
                and(
                    eq(taskTemplateTable.isDeleted, false),
                    isNull(taskTemplateTable.parentTemplateId)
                )
            )
            .orderBy(taskTemplateTable.createdAt)
            .limit(20);
    }

    return await db
        .select(select)
        .from(taskTemplateTable)
        .innerJoin(
            taskTemplateCategoryTable,
            eq(taskTemplateTable.categoryId, taskTemplateCategoryTable.id)
        )
        .where(
            and(
                eq(taskTemplateTable.isDeleted, false),
                isNull(taskTemplateTable.parentTemplateId),
                sql`(
                    to_tsvector('english', ${taskTemplateTable.name})
                    @@ plainto_tsquery('english', ${trimmedQuery})
                    OR ${taskTemplateTable.name} ILIKE ${"%" + trimmedQuery + "%"}
                )`
            )
        )
        .limit(20);
}
