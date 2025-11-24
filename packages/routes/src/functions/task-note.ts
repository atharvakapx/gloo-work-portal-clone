import { db } from "@gloo-work-portal/db";
import { taskNotesTable, taskTable, users } from "@gloo-work-portal/db/schemas";
import type { NewTaskNote } from "@gloo-work-portal/db/types";
import type {
    CreateTaskNoteSchema,
    UpdateTaskNoteSchema,
} from "@gloo-work-portal/validators/task-note";
import { and, desc, eq } from "drizzle-orm";

function getTaskNoteSelect() {
    return {
        id: taskNotesTable.id,
        taskId: taskNotesTable.taskId,
        content: taskNotesTable.content,
        createdAt: taskNotesTable.createdAt,
        updatedAt: taskNotesTable.updatedAt,
        createdBy: {
            id: users.id,
            name: users.name,
        },
    };
}

export async function createTaskNote(
    data: CreateTaskNoteSchema & {
        createdBy: string;
        taskId: string;
    }
) {
    const { createdBy, content, taskId } = data;

    // Check if the task exists
    const [existingTask] = await db
        .select({ id: taskTable.id })
        .from(taskTable)
        .where(eq(taskTable.id, taskId));

    if (!existingTask) {
        throw new Error(`Task with ID "${taskId}" not found.`);
    }

    const noteData: NewTaskNote = {
        taskId,
        createdBy,
        content,
    };

    const [createdNote] = await db
        .insert(taskNotesTable)
        .values(noteData)
        .returning({
            id: taskNotesTable.id,
        });

    return createdNote;
}

export async function getAllNotesOfTask({ taskId }: { taskId: string }) {
    // Check if the task exists
    const [existingTask] = await db
        .select({ id: taskTable.id })
        .from(taskTable)
        .where(eq(taskTable.id, taskId));

    if (!existingTask) {
        throw new Error(`Task with ID "${taskId}" not found.`);
    }

    const notes = await db
        .select(getTaskNoteSelect())
        .from(taskNotesTable)
        .innerJoin(users, eq(taskNotesTable.createdBy, users.id))
        .where(
            and(
                eq(taskNotesTable.taskId, taskId),
                eq(taskNotesTable.isDeleted, false)
            )
        )
        .orderBy(desc(taskNotesTable.createdAt));

    return notes;
}

export async function updateTaskNote(
    data: UpdateTaskNoteSchema & { id: string; userId: string }
) {
    const { id, content, userId } = data;

    // Check if the note exists and belongs to the user
    const [existingNote] = await db
        .select({
            id: taskNotesTable.id,
            createdBy: taskNotesTable.createdBy,
        })
        .from(taskNotesTable)
        .where(
            and(eq(taskNotesTable.id, id), eq(taskNotesTable.isDeleted, false))
        );

    if (!existingNote) {
        throw new Error(`Note with ID "${id}" not found.`);
    }

    if (existingNote.createdBy !== userId) {
        throw new Error("You don't have permission to update this note.");
    }

    await db
        .update(taskNotesTable)
        .set({ content })
        .where(eq(taskNotesTable.id, id));

    return { id };
}

export async function deleteTaskNote(data: { id: string; userId: string }) {
    const { id, userId } = data;

    // Check if the note exists and belongs to the user
    const [existingNote] = await db
        .select({
            id: taskNotesTable.id,
            createdBy: taskNotesTable.createdBy,
        })
        .from(taskNotesTable)
        .where(
            and(eq(taskNotesTable.id, id), eq(taskNotesTable.isDeleted, false))
        );

    if (!existingNote) {
        throw new Error(`Note with ID "${id}" not found.`);
    }

    if (existingNote.createdBy !== userId) {
        throw new Error("You don't have permission to delete this note.");
    }

    await db
        .update(taskNotesTable)
        .set({ isDeleted: true })
        .where(eq(taskNotesTable.id, id));

    return { id };
}
