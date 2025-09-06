import {
    AUTHENTICATION_METHODS,
    PASSWORD_ACCESS_TYPES,
} from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createPasswordSchema = z
    .object({
        name: z.string().trim().min(1, "Name is required"),
        category: z.string().trim().min(1, "Category is required"),
        url: z.string().trim().min(1, "URL is required"),
        username: z.string().trim().min(1, "Username is required"),
        password: z.string().trim().optional(),
        twoFactor: z.enum(Object.values(AUTHENTICATION_METHODS)),
        accessType: z.enum(Object.values(PASSWORD_ACCESS_TYPES)),
        twoFactorDetails: z.string().trim().optional(),
        additionalNote: z.string().trim().optional(),
        isPasswordRequired: z.boolean(),
        sharedWithUsers: z
            .array(z.string().trim().min(1))
            .nullable()
            .optional(),
    })
    .check((ctx) => {
        if (
            ctx.value.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS &&
            (!ctx.value.sharedWithUsers ||
                ctx.value.sharedWithUsers.length === 0)
        ) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message:
                    "Please add at least one user to share this password with.",
                path: ["sharedWithUsers"],
            });
        }

        if (ctx.value.isPasswordRequired && !ctx.value.password) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message: "Password is required.",
                path: ["password"],
            });
        }
    });

export const updatePasswordSchema = createPasswordSchema
    .partial()
    .check((ctx) => {
        // Only validate required fields if they exist in the update
        if (
            ctx.value.accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS &&
            ctx.value.sharedWithUsers !== undefined &&
            (!ctx.value.sharedWithUsers ||
                ctx.value.sharedWithUsers.length === 0)
        ) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message:
                    "Please add at least one user to share this password with.",
                path: ["sharedWithUsers"],
            });
        }

        // Only validate password if isPasswordRequired is being updated and is true
        if (
            ctx.value.isPasswordRequired === true &&
            ctx.value.password !== undefined &&
            !ctx.value.password
        ) {
            ctx.issues.push({
                code: "custom",
                input: ctx.value,
                message: "Password is required.",
                path: ["password"],
            });
        }
    });

export type CreatePasswordSchema = z.infer<typeof createPasswordSchema>;

export type UpdatePasswordSchema = z.infer<typeof updatePasswordSchema>;
