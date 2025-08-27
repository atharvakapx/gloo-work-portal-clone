import {
    AUTHENTICATION_METHODS,
    PASSWORD_ACCESS_TYPES,
    PASSWORD_CATEGORIES,
} from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createPasswordSchema = z
    .object({
        name: z.string().trim().min(1, "Name is required"),
        category: z.enum(Object.values(PASSWORD_CATEGORIES)),
        url: z.string().trim().min(1, "URL is required"),
        username: z.string().trim().min(1, "Username is required"),
        password: z.string().trim().min(1, "Password is required"),
        twoFactor: z.enum(Object.values(AUTHENTICATION_METHODS)),
        accessType: z.enum(Object.values(PASSWORD_ACCESS_TYPES)),
        twoFactorDetails: z.string().trim().optional(),
        additionalNote: z.string().trim().optional(),
        sharedWithUsers: z
            .array(z.string().trim().min(1))
            .nullable()
            .optional(),
    })
    .check((ctx) => {
        const { sharedWithUsers, accessType } = ctx.value;
        if (
            accessType === PASSWORD_ACCESS_TYPES.SHARED_TO_USERS &&
            (!sharedWithUsers || sharedWithUsers.length === 0)
        ) {
            ctx.issues.push({
                code: "custom",
                input: sharedWithUsers,
                message:
                    "Please add at least one user to share this password with.",
                path: ["sharedWithUsers"],
            });
        }
    });

export const updatePasswordSchema = createPasswordSchema.partial();

export type CreatePasswordSchema = z.infer<typeof createPasswordSchema>;

export type UpdatePasswordSchema = z.infer<typeof updatePasswordSchema>;
