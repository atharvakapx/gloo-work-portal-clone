import { z } from "zod";

const baseTemplateSubtaskFields = z.object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional().nullable(),
    isUrgent: z.boolean().optional().default(false),
    isBillable: z.boolean().optional().default(true),
    startDate: z.string().trim().optional().nullable(),
    dueDate: z.string().trim().optional().nullable(),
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
            if (val === null || val === undefined || val === "") return null;
            const num = typeof val === "string" ? parseFloat(val) : val;
            return isNaN(num) ? null : num.toString();
        }),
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

export const createTemplateSubtaskSchema = baseTemplateSubtaskFields.check(
    (ctx) => {
        const { startDate, dueDate, startTime, endTime } = ctx.value;

        const hasStart = !!startDate && startDate.trim() !== "";
        const hasDue = !!dueDate && dueDate.trim() !== "";
        if (hasStart && !hasDue) {
            ctx.issues.push({
                code: "custom",
                path: ["dueDate"],
                input: ctx.value,
                message: "Due date is required when start date is provided",
            });
        }
        if (hasDue && !hasStart) {
            ctx.issues.push({
                code: "custom",
                path: ["startDate"],
                input: ctx.value,
                message: "Start date is required when due date is provided",
            });
        }
        if (hasStart && hasDue && dueDate < startDate) {
            ctx.issues.push({
                code: "custom",
                path: ["dueDate"],
                input: ctx.value,
                message: "Due date must be on or after the start date",
            });
        }

        if (startTime && !endTime) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime"],
                input: ctx.value,
                message: "End time is required when start time is provided",
            });
        }
        if (endTime && !startTime) {
            ctx.issues.push({
                code: "custom",
                path: ["startTime"],
                input: ctx.value,
                message: "Start time is required when end time is provided",
            });
        }
        if (startTime && endTime) {
            const [sH, sM] = startTime.split(":").map(Number);
            const [eH, eM] = endTime.split(":").map(Number);
            if (eH * 60 + eM <= sH * 60 + sM) {
                ctx.issues.push({
                    code: "custom",
                    path: ["endTime"],
                    input: ctx.value,
                    message: "End time must be after start time",
                });
            }
        }
    }
);

export const updateTemplateSubtaskSchema = baseTemplateSubtaskFields
    .partial()
    .check((ctx) => {
        const { startDate, dueDate, startTime, endTime } = ctx.value;

        // Only run date pairing validation when at least one date field is in the payload
        if (startDate !== undefined || dueDate !== undefined) {
            const hasStart = !!startDate && startDate.trim() !== "";
            const hasDue = !!dueDate && dueDate.trim() !== "";
            if (hasStart && !hasDue) {
                ctx.issues.push({
                    code: "custom",
                    path: ["dueDate"],
                    input: ctx.value,
                    message: "Due date is required when start date is provided",
                });
            }
            if (hasDue && !hasStart) {
                ctx.issues.push({
                    code: "custom",
                    path: ["startDate"],
                    input: ctx.value,
                    message: "Start date is required when due date is provided",
                });
            }
            if (hasStart && hasDue && dueDate < startDate) {
                ctx.issues.push({
                    code: "custom",
                    path: ["dueDate"],
                    input: ctx.value,
                    message: "Due date must be on or after the start date",
                });
            }
        }

        // Only run time pairing validation when at least one time field is in the payload
        if (startTime !== undefined || endTime !== undefined) {
            if (startTime && !endTime) {
                ctx.issues.push({
                    code: "custom",
                    path: ["endTime"],
                    input: ctx.value,
                    message: "End time is required when start time is provided",
                });
            }
            if (endTime && !startTime) {
                ctx.issues.push({
                    code: "custom",
                    path: ["startTime"],
                    input: ctx.value,
                    message: "Start time is required when end time is provided",
                });
            }
            if (startTime && endTime) {
                const [sH, sM] = startTime.split(":").map(Number);
                const [eH, eM] = endTime.split(":").map(Number);
                if (eH * 60 + eM <= sH * 60 + sM) {
                    ctx.issues.push({
                        code: "custom",
                        path: ["endTime"],
                        input: ctx.value,
                        message: "End time must be after start time",
                    });
                }
            }
        }
    });

export const reorderTemplateSubtasksSchema = z.object({
    orderedIds: z
        .array(z.string().min(1))
        .min(1, "At least one ID is required"),
});

export type CreateTemplateSubtaskSchema = z.infer<
    typeof createTemplateSubtaskSchema
>;

export type UpdateTemplateSubtaskSchema = z.infer<
    typeof updateTemplateSubtaskSchema
>;

export type ReorderTemplateSubtasksSchema = z.infer<
    typeof reorderTemplateSubtasksSchema
>;
