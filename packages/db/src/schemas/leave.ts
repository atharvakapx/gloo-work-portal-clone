import type {
    HalfDayPeriodValue,
    LeaveApplicationStatusValue,
    LeaveBalanceAdjustmentTypeValue,
    LeaveTypeValue,
} from "@gloo-work-portal/types/db";
import {
    boolean,
    date,
    integer,
    numeric,
    pgTable,
    text,
    time,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";
import { uploadTable } from "./upload";

export const leaveApplicationTable = pgTable("leave_applications", {
    id: getTableIdColumnType("LEAVE_APPLICATION"),
    ...getTableTrackingColumns(),
    userId: text("user_id")
        .notNull()
        .references(() => users.id),
    appliedBy: text("applied_by")
        .notNull()
        .references(() => users.id),
    leaveType: text("leave_type").notNull().$type<LeaveTypeValue>(),
    status: text("status")
        .notNull()
        .$type<LeaveApplicationStatusValue>()
        .default("pending"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    startTime: time("start_time"),
    endTime: time("end_time"),
    isHalfDay: boolean("is_half_day").notNull().default(false),
    halfDayPeriod: text("half_day_period").$type<HalfDayPeriodValue>(),
    reason: text("reason"),
    othersDescription: text("others_description"),
    totalDays: numeric("total_days", { precision: 5, scale: 2 }).notNull(),
    totalHours: numeric("total_hours", { precision: 5, scale: 2 }),
    approvedBy: text("approved_by").references(() => users.id),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    declinedBy: text("declined_by").references(() => users.id),
    declinedAt: timestamp("declined_at", { withTimezone: true }),
    declineReason: text("decline_reason"),
    cancelledBy: text("cancelled_by").references(() => users.id),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    year: integer("year").notNull(),
    timeEntryId: text("time_entry_id"),
});

export const leaveDocumentTable = pgTable("leave_documents", {
    id: getTableIdColumnType("LEAVE_DOCUMENT"),
    ...getTableTrackingColumns(),
    leaveApplicationId: text("leave_application_id")
        .notNull()
        .references(() => leaveApplicationTable.id, { onDelete: "cascade" }),
    uploadId: text("upload_id")
        .notNull()
        .references(() => uploadTable.id),
});

export const leaveBalanceTable = pgTable(
    "leave_balances",
    {
        id: getTableIdColumnType("LEAVE_BALANCE"),
        ...getTableTrackingColumns(),
        userId: text("user_id")
            .notNull()
            .references(() => users.id),
        year: integer("year").notNull(),
        annualQuota: numeric("annual_quota", { precision: 5, scale: 2 })
            .notNull()
            .default("14"),
        medicalQuota: numeric("medical_quota", { precision: 5, scale: 2 })
            .notNull()
            .default("14"),
        childcareQuota: numeric("childcare_quota", { precision: 5, scale: 2 })
            .notNull()
            .default("6"),
        compassionateQuota: numeric("compassionate_quota", {
            precision: 5,
            scale: 2,
        })
            .notNull()
            .default("3"),
        offInLieuQuota: numeric("off_in_lieu_quota", {
            precision: 5,
            scale: 2,
        })
            .notNull()
            .default("0"),
    },
    (table) => [
        uniqueIndex("leave_balance_user_year_idx").on(table.userId, table.year),
    ]
);

export const leaveBalanceAdjustmentTable = pgTable(
    "leave_balance_adjustments",
    {
        id: getTableIdColumnType("LEAVE_BALANCE_ADJUSTMENT"),
        ...getTableTrackingColumns(),
        leaveBalanceId: text("leave_balance_id")
            .notNull()
            .references(() => leaveBalanceTable.id, { onDelete: "cascade" }),
        adjustmentType: text("adjustment_type")
            .notNull()
            .$type<LeaveBalanceAdjustmentTypeValue>(),
        days: numeric("days", { precision: 5, scale: 2 }).notNull(),
        leaveType: text("leave_type").notNull().$type<LeaveTypeValue>(),
        reason: text("reason").notNull(),
        adjustedBy: text("adjusted_by")
            .notNull()
            .references(() => users.id),
    }
);

export const offInLieuTable = pgTable("off_in_lieu", {
    id: getTableIdColumnType("OFF_IN_LIEU"),
    ...getTableTrackingColumns(),
    userId: text("user_id")
        .notNull()
        .references(() => users.id),
    grantedBy: text("granted_by")
        .notNull()
        .references(() => users.id),
    date: date("date").notNull(),
    hours: numeric("hours", { precision: 5, scale: 2 }).notNull(),
    reason: text("reason").notNull(),
    isUsed: boolean("is_used").notNull().default(false),
    usedInLeaveApplicationId: text("used_in_leave_application_id").references(
        () => leaveApplicationTable.id
    ),
    year: integer("year").notNull(),
});

export const publicHolidayTable = pgTable("public_holidays", {
    id: getTableIdColumnType("PUBLIC_HOLIDAY"),
    ...getTableTrackingColumns(),
    name: text("name").notNull(),
    date: date("date").notNull(),
    country: text("country").notNull(),
    year: integer("year").notNull(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
});

export const blockOutDateTable = pgTable("block_out_dates", {
    id: getTableIdColumnType("BLOCK_OUT_DATE"),
    ...getTableTrackingColumns(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    reason: text("reason").notNull(),
    createdBy: text("created_by")
        .notNull()
        .references(() => users.id),
    appliesToAll: boolean("applies_to_all").notNull().default(true),
});

export const leaveSettingsTable = pgTable("leave_settings", {
    id: getTableIdColumnType("LEAVE_SETTINGS"),
    ...getTableTrackingColumns(),
    maxConcurrentLeaves: integer("max_concurrent_leaves").notNull().default(3),
    updatedBy: text("updated_by")
        .notNull()
        .references(() => users.id),
});
