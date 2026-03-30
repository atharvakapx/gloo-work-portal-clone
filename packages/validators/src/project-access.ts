import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createProjectAccessSchema = z.object({
    items: z
        .array(
            z
                .object({
                    userId: z.string(),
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
                .superRefine((item, ctx) => {
                    if (item.access === true && !item.userId) {
                        ctx.addIssue({
                            code: "custom",
                            path: ["userId"],
                            message: "User is required!",
                        });
                    }
                    if (item.access === true && !item.accessType) {
                        ctx.addIssue({
                            code: "custom",
                            path: ["accessType"],
                            message:
                                "Access type is required when access is granted",
                        });
                    }
                })
        )
        .min(1, "At least one item is required"),
});

export type CreateProjectAccessSchema = z.infer<
    typeof createProjectAccessSchema
>;
