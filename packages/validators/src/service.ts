import { z } from "zod";

/**
 * Each user assignment includes their own hours
 */
const serviceUserSchema = z.object({
    userId: z.string().trim().min(1, "User is required"),
    sHours: z.number().min(0, "Standard hours is required"),
    nsHours: z.number().min(0, "Non-standard hours is required"),
});

export const createServiceSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    categoryId: z.string().trim().min(1, "Category is required"),
    description: z.string().trim().optional(),

    assignedUsers: z
        .array(serviceUserSchema)
        .min(1, "At least one assigned user is required"),
});

export const updateServiceSchema = createServiceSchema.partial();

export type CreateServiceSchema = z.infer<typeof createServiceSchema>;

export type UpdateServiceSchema = z.infer<typeof updateServiceSchema>;
