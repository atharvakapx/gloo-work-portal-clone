import {
    TIME_ENTRY_CATEGORIES,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    constructDateFromISOString,
    isValidDate,
} from "@gloo-work-portal/utils/date";
import { z } from "zod";

// Helper to validate ISO date strings
const isoDateString = z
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
    .transform((val) => val && constructDateFromISOString(val));

// Helper to validate time string (HH:MM:SS)
const timeString = z.string().regex(/^([0-1]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/, {
    message: "Invalid time format. Expected HH:MM or HH:MM:SS",
});

export const createTimeEntrySchema = z
    .object({
        // Core fields
        title: z.string().min(1, "Title is required"),
        description: z.string().optional(),
        type: z.enum(Object.values(TIME_ENTRY_TYPES)),
        status: z.enum(Object.values(TIME_ENTRY_STATUS)),

        // User associations
        userId: z.string().min(1, "User ID is required"),

        // Project/Client associations
        clientId: z.string().optional(),
        projectId: z.string().optional(),

        // Time details
        date: isoDateString,
        startTime: timeString,
        endTime: timeString,
        timezone: z.string(),
        allDay: z.boolean().default(false),

        // Classification
        category: z.enum(Object.values(TIME_ENTRY_CATEGORIES)),
        isBillable: z.boolean().default(true),
        hourlyRate: z
            .number()
            .positive("Hourly rate must be positive")
            .nullable()
            .optional(),

        // Visual/UX
        color: z.string().optional(),
        isHighPriority: z.boolean().default(false),

        // Location
        location: z.string().optional(),
        meetingUrl: z.string().url("Invalid meeting URL").optional(),

        // Recurrence
        recurrencePatternId: z.string().optional(),
        originalDate: isoDateString.optional(),
        isRecurrenceException: z.boolean().default(false),

        // Notes
        notes: z.array(z.string()).default([]),
    })
    .check((ctx) => {
        // 1. Time range check: endTime must be after startTime unless allDay = true
        if (!ctx.value.allDay && ctx.value.startTime >= ctx.value.endTime) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime"],
                input: ctx.value,
                message: "End time must be after start time.",
            });
        }

        // 3. Billable check: hourlyRate is required and > 0 if isBillable is true
        if (
            ctx.value.isBillable &&
            (!ctx.value.hourlyRate || ctx.value.hourlyRate <= 0)
        ) {
            ctx.issues.push({
                code: "custom",
                path: ["hourlyRate"],
                input: ctx.value,

                message:
                    "Hourly rate must be a positive number if entry is billable.",
            });
        }

        // 4. Recurrence exception check
        if (ctx.value.isRecurrenceException && !ctx.value.originalDate) {
            ctx.issues.push({
                code: "custom",
                path: ["originalDate"],
                input: ctx.value,

                message:
                    "Original date is required if this is a recurrence exception.",
            });
        }
    });

export const updateTimeEntrySchema = createTimeEntrySchema.partial();

export type CreateEntrySchema = z.infer<typeof createTimeEntrySchema>;

export type UpdateTimeEntrySchema = z.infer<typeof updateTimeEntrySchema>;
