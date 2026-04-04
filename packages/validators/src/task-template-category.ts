import { z } from "zod";

export const createTaskTemplateCategorySchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
});

export const updateTaskTemplateCategorySchema =
    createTaskTemplateCategorySchema.partial();

export type CreateTaskTemplateCategorySchema = z.infer<
    typeof createTaskTemplateCategorySchema
>;

export type UpdateTaskTemplateCategorySchema = z.infer<
    typeof updateTaskTemplateCategorySchema
>;
