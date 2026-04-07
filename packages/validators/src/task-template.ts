import { z } from "zod";

export const createTaskTemplateSchema = z.object({
    name: z.string().trim().min(1, "Template name is required"),
    categoryId: z.string().trim().min(1, "Category is required"),
    clientId: z.string().trim().optional().nullable(),
    parentTemplateId: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    estimatedHours: z
        .union([z.string(), z.number()])
        .optional()
        .nullable()
        .transform((val) => {
            if (val === null || val === undefined || val === "") return null;
            const num = typeof val === "string" ? parseFloat(val) : val;
            return isNaN(num) ? null : num.toString();
        }),
    additionalLinks: z
        .array(
            z.object({
                description: z.string(),
                link: z.string(),
            })
        )
        .optional(),
    assignees: z
        .array(z.string().trim().min(1, "Assignee ID is required"))
        .optional(),
    subtaskIds: z
        .array(z.string().trim().min(1, "Subtask ID is required"))
        .optional(),
});

export const updateTaskTemplateSchema = createTaskTemplateSchema.partial();

export type CreateTaskTemplateSchema = z.infer<typeof createTaskTemplateSchema>;

export type UpdateTaskTemplateSchema = z.infer<typeof updateTaskTemplateSchema>;
