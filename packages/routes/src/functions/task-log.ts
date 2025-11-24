import { db } from "@gloo-work-portal/db";
import { taskLogsTable, taskTable, users } from "@gloo-work-portal/db/schemas";
import { desc, eq } from "drizzle-orm";

function getTaskLogSelect() {
    return {
        id: taskLogsTable.id,
        statusFrom: taskLogsTable.statusFrom,
        statusTo: taskLogsTable.statusTo,
        createdAt: taskLogsTable.createdAt,
        changedBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function getAllLogsOfTask({ taskId }: { taskId: string }) {
    // Check if the task exists
    const [existingTask] = await db
        .select({ id: taskTable.id })
        .from(taskTable)
        .where(eq(taskTable.id, taskId));

    if (!existingTask) {
        throw new Error(`Task with ID "${taskId}" not found.`);
    }

    const logs = await db
        .select(getTaskLogSelect())
        .from(taskLogsTable)
        .innerJoin(users, eq(taskLogsTable.changedBy, users.id))
        .where(eq(taskLogsTable.taskId, taskId))
        .orderBy(desc(taskLogsTable.createdAt));

    return logs;
}
