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
    .min(1, "Date is required")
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

        // Project/Client/Lead associations
        clientId: z.string().optional(),
        projectId: z.string().optional(),
        taskId: z.string().optional().nullable(),
        leadId: z.string().optional(),

        // Time details
        date: isoDateString,
        startTime: timeString.optional().nullable(),
        endTime: timeString.optional().nullable(),
        timezone: z.string(),
        allDay: z.boolean().default(false),
        isUnscheduled: z.boolean().default(false), // True for tasks without specific time slots

        // Duration
        durationInHours: z
            .number()
            .min(0.01, "Duration must be greater than 0")
            .max(24, "Duration must not exceed 24 hours"),

        // Classification
        category: z.enum(Object.values(TIME_ENTRY_CATEGORIES)),
        isBillable: z.boolean().default(false),
        hourlyRate: z
            .number()
            .positive("Hourly rate must be positive")
            .nullable()
            .optional(),

        // Visual/UX
        color: z.string().optional(),
        isHighPriority: z.boolean().optional(),

        // Location
        location: z.string().optional(),
        meetingUrl: z.url("Invalid meeting URL").optional(),

        // Recurrence
        recurrencePatternId: z.string().optional(),
        originalDate: isoDateString.optional(),
        isRecurrenceException: z.boolean().default(false),

        // Notes
        notes: z.array(z.string()).optional(),

        // Additional Links
        additionalLinks: z
            .array(
                z.object({
                    description: z.string(),
                    link: z.string(),
                })
            )
            .optional(),
    })
    .check((ctx) => {
        // 1. Time range check: endTime must be after startTime unless allDay = true or isUnscheduled = true
        const hasStartTime =
            ctx.value.startTime !== null && ctx.value.startTime !== undefined;
        const hasEndTime =
            ctx.value.endTime !== null && ctx.value.endTime !== undefined;

        if (
            !ctx.value.allDay &&
            !ctx.value.isUnscheduled &&
            hasStartTime &&
            hasEndTime &&
            ctx.value.startTime! >= ctx.value.endTime!
        ) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime"],
                input: ctx.value,
                message: "End time must be after start time.",
            });
        }

        // If not unscheduled and not allDay, both times are required
        if (
            !ctx.value.isUnscheduled &&
            !ctx.value.allDay &&
            (!hasStartTime || !hasEndTime)
        ) {
            ctx.issues.push({
                code: "custom",
                path: ["startTime"],
                input: ctx.value,
                message:
                    "Start and end times are required for scheduled entries.",
            });
        }

        // 2. leadId check for pitch category
        if (ctx.value.category === "pitch" && !ctx.value.leadId) {
            ctx.issues.push({
                code: "custom",
                path: ["leadId"],
                input: ctx.value,
                message: "Lead is required for pitch category.",
            });
        }

        // 3. projectId check for projects category
        if (ctx.value.category === "projects" && !ctx.value.projectId) {
            ctx.issues.push({
                code: "custom",
                path: ["projectId"],
                input: ctx.value,
                message: "Project is required.",
            });
        }

        // 4. projectId check for retainers category
        if (ctx.value.category === "retainers" && !ctx.value.projectId) {
            ctx.issues.push({
                code: "custom",
                path: ["projectId"],
                input: ctx.value,
                message: "Retainer is required.",
            });
        }

        // 5. Billable check: hourlyRate is required and > 0 if isBillable is true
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

        // 6. Recurrence exception check
        if (ctx.value.isRecurrenceException && !ctx.value.originalDate) {
            ctx.issues.push({
                code: "custom",
                path: ["originalDate"],
                input: ctx.value,

                message:
                    "Original date is required if this is a recurrence exception.",
            });
        }

        // duration check
        if (ctx.value.durationInHours > 24) {
            ctx.issues.push({
                code: "custom",
                path: ["endTime", "startTime"],
                message: "Duration cannot exceed 24 hours.",
                input: ctx.value,
            });
        }
    });

export const extendedTimeEntrySchema = createTimeEntrySchema
    .omit({ userId: true })
    .extend({
        userIds: z
            .array(z.string())
            .min(1, "At least one user must be selected"),
    });

export type ExtendedTimeEntrySchema = z.input<typeof extendedTimeEntrySchema>;

export const updateTimeEntrySchema = createTimeEntrySchema.partial();

export type CreateTimeEntrySchema = z.infer<typeof createTimeEntrySchema>;

export type UpdateTimeEntrySchema = z.infer<typeof updateTimeEntrySchema>;
