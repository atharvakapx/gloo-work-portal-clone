import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.email().trim().min(1, "Email is required"),
    type: z.enum(Object.values(USER_TYPES)),
    role: z.string().trim().optional().nullable(),
    country: z.string().trim().optional().nullable(),
    phone: z.string().trim().optional().nullable(),
    discordUsername: z.string().trim().optional().nullable(),
    title: z.string().trim().optional().nullable(),
    baseCostPerHour: z
        .number()
        .min(0, "Base cost per hour cannot be negative")
        .optional()
        .nullable(),
    agencyCostPerHour: z
        .number()
        .min(0, "Agency cost per hour cannot be negative")
        .optional()
        .nullable(),
    description: z.string().trim().optional().nullable(),
    imageId: z.string().optional().nullable(),
    departmentId: z.string().trim().min(1, "Department is required"),
    birthday: z.string().optional().nullable(),
    availableHoursPerMonth: z
        .number()
        .min(1, "Must be at least 1 hour")
        .max(744, "Cannot exceed 744 hours per month")
        .optional()
        .nullable(),
    startDate: z.string().optional().nullable(),
    managerIds: z.array(z.string()).optional(),
});

export const updateUserSchema = createUserSchema.partial();

export type CreateUserSchema = z.infer<typeof createUserSchema>;

export type UpdateUserSchema = z.infer<typeof updateUserSchema>;
