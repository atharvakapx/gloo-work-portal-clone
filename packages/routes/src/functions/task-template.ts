import {
    buildSearchQuery,
    buildSortQuery,
    getTotalCount,
} from "@gloo-work-portal/api-utils/db";
import { db } from "@gloo-work-portal/db";
import {
    clientTable,
    taskTemplateAssigneeTable,
    taskTemplateCategoryTable,
    taskTemplateSubtaskAssigneeTable,
    taskTemplateSubtaskTable,
    taskTemplateTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewTaskTemplate,
    NewTaskTemplateAssignee,
} from "@gloo-work-portal/db/types";
import type { ApiParams } from "@gloo-work-portal/types/api";
import type {
    CreateTaskTemplateSchema,
    UpdateTaskTemplateSchema,
} from "@gloo-work-portal/validators/task-template";
import { SQL, and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getPaginationMetadata } from "../utils/pagination";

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

    // Fetch template subtasks
    const subtasks = await db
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
            sortOrder: taskTemplateSubtaskTable.sortOrder,
        })
        .from(taskTemplateSubtaskTable)
        .where(
            and(
                eq(taskTemplateSubtaskTable.templateId, template.id),
                eq(taskTemplateSubtaskTable.isDeleted, false)
            )
        )
        .orderBy(asc(taskTemplateSubtaskTable.sortOrder));

    // Fetch assignees for all subtasks in a single query
    const allSubtaskIds = subtasks.map((s) => s.id);
    const allSubtaskAssignees =
        allSubtaskIds.length > 0
            ? await db
                  .select({
                      id: users.id,
                      name: users.name,
                      subtaskId: taskTemplateSubtaskAssigneeTable.subtaskId,
                  })
                  .from(taskTemplateSubtaskAssigneeTable)
                  .innerJoin(
                      users,
                      eq(users.id, taskTemplateSubtaskAssigneeTable.userId)
                  )
                  .where(
                      inArray(
                          taskTemplateSubtaskAssigneeTable.subtaskId,
                          allSubtaskIds
                      )
                  )
            : [];

    // Group assignees by subtaskId
    const assigneesBySubtaskId = new Map<
        string,
        { id: string; name: string }[]
    >();
    for (const assignee of allSubtaskAssignees) {
        const list = assigneesBySubtaskId.get(assignee.subtaskId) ?? [];
        list.push({ id: assignee.id, name: assignee.name ?? "" });
        assigneesBySubtaskId.set(assignee.subtaskId, list);
    }

    const subtasksWithAssignees = subtasks.map((subtask) => ({
        ...subtask,
        assignees: assigneesBySubtaskId.get(subtask.id) ?? [],
    }));

    return {
        ...template,
        client: template.client?.id ? template.client : null,
        assignees,
        subtasks: subtasksWithAssignees,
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
        .where(
            and(
                eq(taskTemplateTable.parentTemplateId, id),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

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

        // Soft delete subtasks and clean up their assignees
        const subtasksToDelete = await trx
            .select({ id: taskTemplateSubtaskTable.id })
            .from(taskTemplateSubtaskTable)
            .where(
                inArray(taskTemplateSubtaskTable.templateId, allTemplateIds)
            );

        if (subtasksToDelete.length > 0) {
            const subtaskIds = subtasksToDelete.map((s) => s.id);

            await trx
                .update(taskTemplateSubtaskTable)
                .set({ isDeleted: true })
                .where(inArray(taskTemplateSubtaskTable.id, subtaskIds));

            await trx
                .delete(taskTemplateSubtaskAssigneeTable)
                .where(
                    inArray(
                        taskTemplateSubtaskAssigneeTable.subtaskId,
                        subtaskIds
                    )
                );
        }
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
