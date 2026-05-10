import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

const projectAccessItemSchema = z
    .object({
        userId: z.string(),
        accessType: z.enum(Object.values(PROJECT_ACCESS_TYPES)).optional(),
        bHours: z.number().min(0, "Billable hours must be 0 or greater"),
        nbHours: z.number().min(0, "Non-billable hours must be 0 or greater"),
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
                message: "Access type is required when access is granted",
            });
        }
    });

const projectAccessDepartmentSchema = z
    .object({
        departmentId: z.string(),
        bHours: z.number().min(0, "Billable hours must be 0 or greater"),
        nbHours: z.number().min(0, "Non-billable hours must be 0 or greater"),
        access: z.boolean(),
    })
    .superRefine((item, ctx) => {
        if (item.access === true && !item.departmentId) {
            ctx.addIssue({
                code: "custom",
                path: ["departmentId"],
                message: "Department is required!",
            });
        }
    });

export const createProjectAccessSchema = z
    .object({
        items: z.array(projectAccessItemSchema).default([]),
        departments: z.array(projectAccessDepartmentSchema).default([]),
    })
    .superRefine((data, ctx) => {
        const activeUsers = data.items.filter((i) => i.access).length;
        const activeDepts = data.departments.filter((d) => d.access).length;
        if (activeUsers + activeDepts < 1) {
            ctx.addIssue({
                code: "custom",
                path: ["items"],
                message: "At least one user or department is required",
            });
        }
    });

export type CreateProjectAccessSchema = z.infer<
    typeof createProjectAccessSchema
>;
