import { z } from "zod";

export const createTemplateSubtaskSchema = z.object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional().nullable(),
    isUrgent: z.boolean().optional().default(false),
    isBillable: z.boolean().optional().default(true),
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
});

export const updateTemplateSubtaskSchema =
    createTemplateSubtaskSchema.partial();

export type CreateTemplateSubtaskSchema = z.infer<
    typeof createTemplateSubtaskSchema
>;

export type UpdateTemplateSubtaskSchema = z.infer<
    typeof updateTemplateSubtaskSchema
>;
