import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    getStartOfToday,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

export const createTaskSchema = z
    .object({
        parentTaskId: z.string().trim().optional().nullable(),
        title: z.string().trim().min(1, "Title is required"),
        description: z.string().trim().optional().nullable(),
        isUrgent: z.boolean().optional(),
        isBillable: z.boolean(),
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
                    } else if (date < getStartOfToday()) {
                        val.issues.push({
                            code: "custom",
                            message: "Start date cannot be in the past",
                            input: val.value,
                        });
                    }
                }
            }),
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
                    } else if (date < getStartOfToday()) {
                        val.issues.push({
                            code: "custom",
                            message: "Due date cannot be in the past",
                            input: val.value,
                        });
                    }
                }
            }),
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
        estimatedHours: z
            .union([z.string(), z.number()])
            .optional()
            .nullable()
            .transform((val) => {
                // Preserve undefined so updateTask can distinguish "field
                // omitted from payload" (skip column) from "explicit null"
                // (clear column). Treating both as null caused partial
                // updates (e.g. assignees-only) to wipe estimated_hours.
                if (val === undefined) return undefined;
                if (val === null || val === "") return null;
                const num = typeof val === "string" ? parseFloat(val) : val;
                return isNaN(num) ? null : num;
            }),

        assignees: z
            .array(z.string().trim().min(1, "Assignee ID is required"))
            .min(1, "At least one assignee is required"),

        // Template ID - when provided, sub-templates are used to create subtasks automatically
        templateId: z.string().trim().optional(),
    })
    .check((ctx) => {
        // 1. If startTime is provided, endTime must be provided
        if (ctx.value.startTime && !ctx.value.endTime) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime"],
                input: ctx.value,
                message: "End time is required when start time is provided",
            });
        }

        // 2. If endTime is provided, startTime must be provided
        if (ctx.value.endTime && !ctx.value.startTime) {
            ctx.issues.push({
                code: "custom",
                path: ["startTime"],
                input: ctx.value,
                message: "Start time is required when end time is provided",
            });
        }

        // 3. If clearing times, both must be cleared together
        if (
            ctx.value.startTime === null &&
            ctx.value.endTime !== null &&
            ctx.value.endTime !== undefined
        ) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime"],
                input: ctx.value,
                message:
                    "Both start time and end time must be cleared together",
            });
        }
        if (
            ctx.value.endTime === null &&
            ctx.value.startTime !== null &&
            ctx.value.startTime !== undefined
        ) {
            ctx.issues.push({
                code: "custom",
                path: ["startTime"],
                input: ctx.value,
                message:
                    "Both start time and end time must be cleared together",
            });
        }

        // 3. If both startTime and endTime are provided, endTime must be after startTime
        if (ctx.value.startTime && ctx.value.endTime) {
            const [startHours, startMinutes] = ctx.value.startTime
                .split(":")
                .map(Number);
            const [endHours, endMinutes] = ctx.value.endTime
                .split(":")
                .map(Number);

            const startTotalMinutes = startHours * 60 + startMinutes;
            const endTotalMinutes = endHours * 60 + endMinutes;

            if (endTotalMinutes <= startTotalMinutes) {
                ctx.issues.push({
                    code: "custom",
                    path: ["endTime"],
                    input: ctx.value,
                    message: "End time must be after start time",
                });
            }
        }

        // 4. dueDate must be >= startDate
        if (ctx.value.startDate && ctx.value.dueDate) {
            if (ctx.value.dueDate < ctx.value.startDate) {
                ctx.issues.push({
                    code: "custom",
                    path: ["dueDate"],
                    input: ctx.value,
                    message: "Due date must be on or after the start date",
                });
            }
        }

        // 5. If start date is today and start time is provided, it must not be in the past
        if (ctx.value.startDate && ctx.value.startTime) {
            const startDate = constructDateFromISOString(ctx.value.startDate);
            const today = getStartOfToday();
            if (
                isValidDate(startDate) &&
                startDate.getTime() === today.getTime()
            ) {
                const now = new Date();
                const [startH, startM] = ctx.value.startTime
                    .split(":")
                    .map(Number);
                const currentMinutes = now.getHours() * 60 + now.getMinutes();
                const startMinutes = startH * 60 + startM;

                if (startMinutes < currentMinutes) {
                    ctx.issues.push({
                        code: "custom",
                        path: ["startTime"],
                        input: ctx.value,
                        message: "Start time cannot be in the past",
                    });
                }
            }
        }
    });

export const updateTaskSchema = createTaskSchema.partial().extend({
    // Override date fields to remove past-date validation for updates
    // (existing tasks can have dates in the past)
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
        .optional(),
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
        .optional(),
});

export type CreateTaskSchema = z.infer<typeof createTaskSchema>;

export type UpdateTaskSchema = z.infer<typeof updateTaskSchema>;
