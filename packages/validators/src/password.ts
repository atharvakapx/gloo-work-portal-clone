import {
    AUTHENTICATION_METHODS,
    PASSWORD_CATEGORIES,
} from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createPasswordSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),
    category: z.enum(Object.values(PASSWORD_CATEGORIES)),
    url: z.string().trim().min(1, "URL is required"),
    username: z.string().trim().min(1, "Username is required"),
    password: z.string().trim().min(1, "Password is required"),
    twoFactor: z.enum(Object.values(AUTHENTICATION_METHODS)),
    twoFactorDetails: z.string().trim().optional(),
});

export const updatePasswordSchema = createPasswordSchema.partial();

export type CreatePasswordSchema = z.infer<typeof createPasswordSchema>;

export type UpdatePasswordSchema = z.infer<typeof updatePasswordSchema>;
