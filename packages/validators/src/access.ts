import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createUserAccessSchema = z
    .object({
        items: z
            .array(
                z.object({
                    app: z.enum(Object.values(APPS)),
                    role: z.enum(Object.values(APP_ACCESS_TYPES)).optional(),
                    access: z.boolean(),
                })
            )
            .min(1, "At least one item is required"),
    })
    .check((ctx) => {
        ctx.value.items.forEach((item, index) => {
            if (item.access === true && !item.role) {
                ctx.issues.push({
                    code: "custom",
                    path: ["items", index, "role"],
                    input: item,
                    message: "Role is required when access is granted",
                });
            }
        });
    });

export type CreateUserAccessSchema = z.infer<typeof createUserAccessSchema>;
