import { z } from "zod";

export const createTaskNoteSchema = z.object({
    content: z.string().min(1, "Note content is required!"),
});

export const updateTaskNoteSchema = createTaskNoteSchema.partial();

export type CreateTaskNoteSchema = z.infer<typeof createTaskNoteSchema>;
export type UpdateTaskNoteSchema = z.infer<typeof updateTaskNoteSchema>;
