import { z } from "zod";

export const createServiceCategorySchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
});

export type CreateServiceCategorySchema = z.infer<
    typeof createServiceCategorySchema
>;
