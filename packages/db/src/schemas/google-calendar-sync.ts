import { integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

export const googleCalendarSyncStatusEnum = pgEnum(
    "google_calendar_sync_status",
    ["active", "paused", "error", "disconnected"]
);

export const googleCalendarSyncTable = pgTable("google_calendar_sync", {
    id: getTableIdColumnType("GOOGLE_CALENDAR_SYNC"),
    ...getTableTrackingColumns(),
    userId: text("user_id")
        .notNull()
        .unique()
        .references(() => users.id, { onDelete: "cascade" }),
    calendarId: text("calendar_id").notNull().default("primary"),
    syncToken: text("sync_token"),
    lastFullSyncAt: timestamp("last_full_sync_at"),
    lastIncrementalSyncAt: timestamp("last_incremental_sync_at"),
    channelId: text("channel_id"),
    channelResourceId: text("channel_resource_id"),
    channelToken: text("channel_token"),
    channelExpiresAt: timestamp("channel_expires_at"),
    webhookSecret: text("webhook_secret"),
    status: googleCalendarSyncStatusEnum("status").notNull().default("active"),
    lastError: text("last_error"),
    errorCount: integer("error_count").notNull().default(0),
});
