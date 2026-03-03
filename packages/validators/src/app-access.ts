import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import { z } from "zod";

const validApps = Object.values(APPS) as string[];
const validRoles = Object.values(APP_ACCESS_TYPES) as string[];

export const createAppAccessSchema = z
    .object({
        items: z
            .array(
                z.object({
                    app: z.string(),
                    role: z.string().optional(),
                    access: z.boolean(),
                })
            )
            .min(1, "At least one item is required"),
    })
    .check((ctx) => {
        ctx.value.items.forEach((item, index) => {
            if (item.access === true) {
                if (!validApps.includes(item.app)) {
                    ctx.issues.push({
                        code: "custom",
                        path: ["items", index, "app"],
                        input: item,
                        message: "Please select an app",
                    });
                }
                if (!item.role || !validRoles.includes(item.role)) {
                    ctx.issues.push({
                        code: "custom",
                        path: ["items", index, "role"],
                        input: item,
                        message: "Role is required when access is granted",
                    });
                }
            }
        });
    });

export type CreateAppAccessSchema = z.infer<typeof createAppAccessSchema>;
