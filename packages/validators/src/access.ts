import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createUserAccessSchema = z.object({
    userId: z.string().trim().min(1, "User ID is required"),
    items: z
        .array(
            z.object({
                app: z.enum(Object.values(APPS)),
                role: z.enum(Object.values(APP_ACCESS_TYPES)),
            })
        )
        .min(1, "At least one item is required"),
});

export type CreateUserAccessSchema = z.infer<typeof createUserAccessSchema>;
