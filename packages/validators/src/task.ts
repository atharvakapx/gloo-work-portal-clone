import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createTaskSchema = z.object({
    parentTaskId: z.string().trim().optional().nullable(),
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional().nullable(),
    isUrgent: z.boolean().optional(),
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

    // Scheduling fields for time manager integration
    startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)")
        .optional()
        .nullable(),
    endTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)")
        .optional()
        .nullable(),
    estimatedHours: z.number().min(0).optional().nullable(),

    assignees: z
        .array(z.string().trim().min(1, "Assignee ID is required"))
        .optional(),
});

export const updateTaskSchema = createTaskSchema.partial();

export type CreateTaskSchema = z.infer<typeof createTaskSchema>;

export type UpdateTaskSchema = z.infer<typeof updateTaskSchema>;
