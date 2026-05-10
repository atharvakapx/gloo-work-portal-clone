import type { TimeEntryCategoryValue } from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    boolean,
    check,
    date,
    index,
    integer,
    jsonb,
    numeric,
    pgEnum,
    pgTable,
    text,
    time,
    timestamp,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { clientTable } from "./client";
import { leadTable } from "./lead";
import { projectTable } from "./project";
import { taskTable } from "./task";

export const timeEntryTypeEnum = pgEnum("time_entry_type", [
    "time_block",
    "meeting",
    "billed_task",
    "unbilled_task",
    "leave",
]);

export const recurrenceFrequencyEnum = pgEnum("recurrence_frequency", [
    "daily",
    "weekly",
    "monthly",
    "yearly",
]);

export const googleSyncStatusEnum = pgEnum("google_sync_status", [
    "unsynced",
    "pending",
    "synced",
    "error",
    "stale",
]);

export const recurrencePatternTable = pgTable("recurrence_patterns", {
    id: getTableIdColumnType("RECURRENCE_PATTERN"),
    ...getTableTrackingColumns(),
    frequency: recurrenceFrequencyEnum("frequency").notNull(),
    interval: numeric("interval", { precision: 3, scale: 0 })
        .notNull()
        .default("1"),
    daysOfWeek: jsonb("days_of_week").$type<number[]>(), // 0-6 for Sunday-Saturday
    endDate: date("end_date"),
    maxOccurrences: numeric("max_occurrences", { precision: 10, scale: 0 }),
});

export const timeEntryTable = pgTable(
    "time_entries",
    {
        id: getTableIdColumnType("TIME_ENTRY"),
        ...getTableTrackingColumns(),
        // Core fields
        title: text("title").notNull(),
        description: text("description"),
        type: timeEntryTypeEnum("type").notNull().default("time_block"),
        isDeleted: boolean("is_deleted").notNull().default(false),

        // User associations
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
        createdBy: text("created_by")
            .notNull()
            .references(() => users.id),

        // Project/Client/Lead associations
        clientId: text("client_id").references(() => clientTable.id),
        projectId: text("project_id").references(() => projectTable.id),
        taskId: text("task_id").references(() => taskTable.id),
        leadId: text("lead_id").references(() => leadTable.id),

        // Time details
        date: date("date").notNull(),
        startTime: time("start_time"), // Nullable for unscheduled entries
        endTime: time("end_time"), // Nullable for unscheduled entries
        timezone: text("timezone").notNull().default("UTC"),
        allDay: boolean("all_day").notNull().default(false),
        isUnscheduled: boolean("is_unscheduled").notNull().default(false), // True for tasks without specific time slots

        // Duration (computed field - consider making this generated)
        durationInHours: numeric("duration_in_hours", {
            precision: 5,
            scale: 2,
        }).notNull(),

        // Classification
        category: text("category").notNull().$type<TimeEntryCategoryValue>(),
        hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }),

        // Visual/UX
        color: text("color"),
        isHighPriority: boolean("is_high_priority").notNull().default(false),

        // Location
        location: text("location"),
        meetingUrl: text("meeting_url"),

        // Recurrence
        recurrencePatternId: text("recurrence_pattern_id").references(
            () => recurrencePatternTable.id
        ),
        originalDate: date("original_date"), // For tracking exceptions in recurring series
        isRecurrenceException: boolean("is_recurrence_exception")
            .notNull()
            .default(false),

        // Additional data
        notes: jsonb("notes").$type<string[]>().notNull().default([]),
        additionalLinks: jsonb("additional_links")
            .default([])
            .$type<{ description: string; link: string }[]>(),

        // Google Calendar sync
        googleEventId: text("google_event_id"),
        googleCalendarId: text("google_calendar_id"),
        googleEtag: text("google_etag"),
        googleVersion: integer("google_version").notNull().default(0),
        googleLastPushedAt: timestamp("google_last_pushed_at"),
        googleLastPulledAt: timestamp("google_last_pulled_at"),
        googleSyncStatus: googleSyncStatusEnum("google_sync_status")
            .notNull()
            .default("unsynced"),
        googleSyncError: text("google_sync_error"),
        cancelledAt: timestamp("cancelled_at"),
        cancelledBySource: text("cancelled_by_source"),
    },
    (table) => [
        // Time validation - allow unscheduled entries (no times) or valid time ranges
        check(
            "time_range_check",
            sql`${table.isUnscheduled} = true OR ${table.allDay} = true OR (${table.startTime} IS NOT NULL AND ${table.endTime} IS NOT NULL AND ${table.endTime} > ${table.startTime})`
        ),
        check("duration_positive", sql`${table.durationInHours} > 0`),
        check("duration_reasonable", sql`${table.durationInHours} <= 24`),

        // Recurrence validation
        check(
            "recurrence_exception_check",
            sql`
            (${table.isRecurrenceException} = false) OR 
            (${table.isRecurrenceException} = true AND ${table.originalDate} IS NOT NULL)
        `
        ),

        // Google Calendar lookup
        index("time_entries_user_google_event_idx").on(
            table.userId,
            table.googleEventId
        ),
    ]
);
