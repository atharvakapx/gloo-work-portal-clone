import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createProjectAccessSchema = z
    .object({
        items: z
            .array(
                z.object({
                    userId: z.string().min(1, "User is required!"),
                    accessType: z
                        .enum(Object.values(PROJECT_ACCESS_TYPES))
                        .optional(),
                    bHours: z
                        .number()
                        .min(0, "Billable hours must be 0 or greater"),
                    nbHours: z
                        .number()
                        .min(0, "Non-billable hours must be 0 or greater"),
                    access: z.boolean(),
                })
            )
            .min(1, "At least one item is required"),
    })
    .check((ctx) => {
        ctx.value.items.forEach((item, index) => {
            if (item.access === true && !item.accessType) {
                ctx.issues.push({
                    code: "custom",
                    path: ["items", index, "accessType"],
                    input: item,
                    message: "Access type is required when access is granted",
                });
            }
        });
    });

export type CreateProjectAccessSchema = z.infer<
    typeof createProjectAccessSchema
>;
