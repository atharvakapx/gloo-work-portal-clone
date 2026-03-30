import { z } from "zod";

/**
 * Each user assignment includes their own hours
 */
const serviceUserSchema = z.object({
    userId: z.string().trim().min(1, "User is required"),
    bHours: z.number().min(0, "Billable hours is required"),
    nbHours: z.number().min(0, "Non-billable hours is required"),
});

export const createServiceSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    categoryId: z.string().trim().min(1, "Category is required"),
    description: z.string().trim().optional(),

    assignedUsers: z
        .array(serviceUserSchema)
        .min(1, "At least one user is required"),
});

export const updateServiceSchema = createServiceSchema.partial();

export type CreateServiceSchema = z.infer<typeof createServiceSchema>;

export type UpdateServiceSchema = z.infer<typeof updateServiceSchema>;
