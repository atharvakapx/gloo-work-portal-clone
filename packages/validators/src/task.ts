import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createTaskSchema = z.object({
    projectId: z.string().trim().min(1, "Project ID is required"),
    parentTaskId: z.string().trim().optional(),
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional(),
    isUrgent: z.boolean().default(false),
    status: z.enum(Object.values(TASK_STATUS)),
    startDate: z
        .string()
        .min(1, "Start date is required")
        .check((val) => {
            if (val.value) {
                const date = constructDateFromISOString(val.value);
                if (!isValidDate(date)) {
                    val.issues.push({
                        code: "custom",
                        message: "Invalid date, it should be ISO format",
                        input: val.value,
                    });
                }
            }
        })
        .transform((val) => val && constructDateFromISOString(val)),
    dueDate: z
        .string()
        .min(1, "Due date is required")
        .check((val) => {
            if (val.value) {
                const date = constructDateFromISOString(val.value);
                if (!isValidDate(date)) {
                    val.issues.push({
                        code: "custom",
                        message: "Invalid date, it should be ISO format",
                        input: val.value,
                    });
                }
            }
        })
        .transform((val) => val && constructDateFromISOString(val)),
    additionalLinks: z
        .array(
            z.object({
                description: z.string(),
                link: z.string(),
            })
        )
        .optional(),

    assignees: z
        .array(z.string().trim().min(1, "Assignee ID is required"))
        .optional(),
});

export const updateTaskSchema = createTaskSchema.partial();

export type CreateTaskSchema = z.infer<typeof createTaskSchema>;

export type UpdateTaskSchema = z.infer<typeof updateTaskSchema>;
