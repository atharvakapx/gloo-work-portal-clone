import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.email().trim().min(1, "Email is required"),
    type: z.enum(Object.values(USER_TYPES)),
    role: z.string().trim().optional(),
    country: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    discordUsername: z.string().trim().optional(),
    title: z.string().trim().optional(),
    costPerHour: z
        .number()
        .min(0, "Cost per hour cannot be negative")
        .optional()
        .nullable(),
    description: z.string().trim().optional(),
    imageId: z.string().optional(),
});

export const updateUserSchema = createUserSchema.partial();

export type CreateUserSchema = z.infer<typeof createUserSchema>;

export type UpdateUserSchema = z.infer<typeof updateUserSchema>;
