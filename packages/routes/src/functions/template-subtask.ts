import { db } from "@gloo-work-portal/db";
import {
    taskTemplateSubtaskAssigneeTable,
    taskTemplateSubtaskTable,
    taskTemplateTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NewTaskTemplateSubtask,
    NewTaskTemplateSubtaskAssignee,
} from "@gloo-work-portal/db/types";
import type {
    CreateTemplateSubtaskSchema,
    UpdateTemplateSubtaskSchema,
} from "@gloo-work-portal/validators/template-subtask";
import { and, eq, inArray, max } from "drizzle-orm";

export async function createTemplateSubtask(
    data: CreateTemplateSubtaskSchema & { templateId: string }
) {
    const {
        templateId,
        title,
        description,
        isUrgent,
        isBillable,
        startDate,
        dueDate,
        startTime,
        endTime,
        estimatedHours,
        additionalLinks,
        assignees,
    } = data;

    // Validate template exists
    const [template] = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(
            and(
                eq(taskTemplateTable.id, templateId),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    if (!template) {
        throw new Error("Task template not found!");
    }

    const subtask = await db.transaction(async (trx) => {
        const [orderResult] = await trx
            .select({ maxOrder: max(taskTemplateSubtaskTable.sortOrder) })
            .from(taskTemplateSubtaskTable)
            .where(
                and(
                    eq(taskTemplateSubtaskTable.templateId, templateId),
                    eq(taskTemplateSubtaskTable.isDeleted, false)
                )
            );

        const sortOrder = (orderResult?.maxOrder ?? -1) + 1;

        const subtaskData: NewTaskTemplateSubtask = {
            templateId,
            title,
            description: description ?? undefined,
            isUrgent: isUrgent ?? false,
            isBillable: isBillable ?? true,
            startDate: startDate ?? undefined,
            dueDate: dueDate ?? undefined,
            startTime: startTime ?? undefined,
            endTime: endTime ?? undefined,
            estimatedHours: estimatedHours ?? undefined,
            additionalLinks,
            sortOrder,
        };

        const [subtask] = await trx
            .insert(taskTemplateSubtaskTable)
            .values(subtaskData)
            .returning({ id: taskTemplateSubtaskTable.id });

        if (assignees && assignees.length > 0) {
            const assigneeUsers = await trx
                .select({ id: users.id })
                .from(users)
                .where(inArray(users.id, assignees));

            if (assigneeUsers.length !== assignees.length) {
                throw new Error("One or more assignees don't exist!");
            }

            const assigneeData: NewTaskTemplateSubtaskAssignee[] =
                assigneeUsers.map((user) => ({
                    subtaskId: subtask.id,
                    userId: user.id,
                }));

            await trx
                .insert(taskTemplateSubtaskAssigneeTable)
                .values(assigneeData);
        }

        return subtask;
    });

    return subtask;
}

export async function updateTemplateSubtask(
    data: UpdateTemplateSubtaskSchema & { id: string; templateId: string }
) {
    const [existing] = await db
        .select({ id: taskTemplateSubtaskTable.id })
        .from(taskTemplateSubtaskTable)
        .where(
            and(
                eq(taskTemplateSubtaskTable.id, data.id),
                eq(taskTemplateSubtaskTable.templateId, data.templateId),
                eq(taskTemplateSubtaskTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new Error("Template subtask not found!");
    }

    const {
        title,
        description,
        isUrgent,
        isBillable,
        startDate,
        dueDate,
        startTime,
        endTime,
        estimatedHours,
        additionalLinks,
        assignees,
    } = data;

    await db.transaction(async (trx) => {
        const updateData: Partial<NewTaskTemplateSubtask> = {};

        if (title !== undefined) updateData.title = title;
        if (description !== undefined) updateData.description = description;
        if (isUrgent !== undefined) updateData.isUrgent = isUrgent;
        if (isBillable !== undefined) updateData.isBillable = isBillable;
        if (startDate !== undefined) updateData.startDate = startDate ?? null;
        if (dueDate !== undefined) updateData.dueDate = dueDate ?? null;
        if (startTime !== undefined) updateData.startTime = startTime ?? null;
        if (endTime !== undefined) updateData.endTime = endTime ?? null;
        if (estimatedHours !== undefined)
            updateData.estimatedHours = estimatedHours ?? null;
        if (additionalLinks !== undefined)
            updateData.additionalLinks = additionalLinks;

        if (Object.keys(updateData).length > 0) {
            await trx
                .update(taskTemplateSubtaskTable)
                .set(updateData)
                .where(eq(taskTemplateSubtaskTable.id, data.id));
        }

        if (assignees !== undefined) {
            await trx
                .delete(taskTemplateSubtaskAssigneeTable)
                .where(eq(taskTemplateSubtaskAssigneeTable.subtaskId, data.id));

            if (assignees.length > 0) {
                const assigneeUsers = await trx
                    .select({ id: users.id })
                    .from(users)
                    .where(inArray(users.id, assignees));

                if (assigneeUsers.length !== assignees.length) {
                    throw new Error("One or more assignees don't exist!");
                }

                const assigneeData: NewTaskTemplateSubtaskAssignee[] =
                    assigneeUsers.map((user) => ({
                        subtaskId: data.id,
                        userId: user.id,
                    }));

                await trx
                    .insert(taskTemplateSubtaskAssigneeTable)
                    .values(assigneeData);
            }
        }
    });

    return { id: data.id };
}

export async function reorderTemplateSubtasks(
    templateId: string,
    orderedIds: string[]
) {
    const [template] = await db
        .select({ id: taskTemplateTable.id })
        .from(taskTemplateTable)
        .where(
            and(
                eq(taskTemplateTable.id, templateId),
                eq(taskTemplateTable.isDeleted, false)
            )
        );

    if (!template) {
        throw new Error("Task template not found!");
    }

    const existingSubtasks = await db
        .select({ id: taskTemplateSubtaskTable.id })
        .from(taskTemplateSubtaskTable)
        .where(
            and(
                eq(taskTemplateSubtaskTable.templateId, templateId),
                eq(taskTemplateSubtaskTable.isDeleted, false)
            )
        );

    if (orderedIds.length !== existingSubtasks.length) {
        throw new Error("Ordered IDs must include all active subtasks!");
    }

    const existingIds = new Set(existingSubtasks.map((s) => s.id));
    for (const id of orderedIds) {
        if (!existingIds.has(id)) {
            throw new Error(`Subtask with id "${id}" not found!`);
        }
    }

    await db.transaction(async (trx) => {
        for (let i = 0; i < orderedIds.length; i++) {
            await trx
                .update(taskTemplateSubtaskTable)
                .set({ sortOrder: i })
                .where(eq(taskTemplateSubtaskTable.id, orderedIds[i]));
        }
    });

    return { success: true };
}

export async function deleteTemplateSubtask(id: string, templateId: string) {
    const [existing] = await db
        .select({ id: taskTemplateSubtaskTable.id })
        .from(taskTemplateSubtaskTable)
        .where(
            and(
                eq(taskTemplateSubtaskTable.id, id),
                eq(taskTemplateSubtaskTable.templateId, templateId),
                eq(taskTemplateSubtaskTable.isDeleted, false)
            )
        );

    if (!existing) {
        throw new Error("Template subtask not found!");
    }

    await db.transaction(async (trx) => {
        await trx
            .update(taskTemplateSubtaskTable)
            .set({ isDeleted: true })
            .where(eq(taskTemplateSubtaskTable.id, id));

        await trx
            .delete(taskTemplateSubtaskAssigneeTable)
            .where(eq(taskTemplateSubtaskAssigneeTable.subtaskId, id));
    });

    return { id };
}
