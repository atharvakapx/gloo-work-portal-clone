import type {
    NotificationChannelValue,
    NotificationTypeValue,
} from "@gloo-work-portal/types/db";
import { sql } from "drizzle-orm";
import {
    check,
    index,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";
import { getTableIdColumnType, getTableTrackingColumns } from "../utils";
import { users } from "./auth";

// Define notification channels as a constant type

// Main notifications table - stores notification content only
export const notificationTable = pgTable(
    "notifications",
    {
        id: getTableIdColumnType("NOTIFICATION").primaryKey(),
        ...getTableTrackingColumns(),

        // Core fields
        type: text("type").notNull().$type<NotificationTypeValue>(),
        title: text("title").notNull(),
        description: text("description"),
        link: text("link"),
        metadata: jsonb("metadata")
            .$type<Record<string, unknown>>()
            .default({}),

        // Only the user who triggered the notification (optional)
        triggeredByUserId: text("triggered_by_user_id").references(
            () => users.id
        ),
    },
    (table) => [
        // Indexes for better query performance
        index("notifications_type_idx").on(table.type),
        index("notifications_triggered_by_user_id_idx").on(
            table.triggeredByUserId
        ),
        index("notifications_created_at_idx").on(table.createdAt),
    ]
);

// Unified notification recipients table - combines recipient and delivery tracking
export const notificationRecipientTable = pgTable(
    "notification_recipients",
    {
        id: getTableIdColumnType("NOTIFICATION_RECIPIENT").primaryKey(),
        ...getTableTrackingColumns(),

        // Link to notification
        notificationId: text("notification_id")
            .notNull()
            .references(() => notificationTable.id, { onDelete: "cascade" }),

        // Recipient identification (one of these will be filled)
        userId: text("user_id").references(() => users.id, {
            onDelete: "cascade",
        }),
        email: text("email"),
        discordUserId: text("discord_user_id"),

        // Delivery details
        channel: text("channel").notNull().$type<NotificationChannelValue>(),
        status: text("status")
            .notNull()
            .$type<"pending" | "sent" | "failed" | "delivered" | "read">()
            .default("pending"),

        // Timestamps
        sentAt: timestamp("sent_at", { withTimezone: true }),
        deliveredAt: timestamp("delivered_at", { withTimezone: true }),
        readAt: timestamp("read_at", { withTimezone: true }),
        failedAt: timestamp("failed_at", { withTimezone: true }),

        // Error tracking
        errorMessage: text("error_message"),
        retryCount: integer("retry_count").notNull().default(0),

        // Queue job tracking
        jobId: text("job_id"),
    },
    (table) => [
        // Core indexes for performance
        index("recipients_notification_id_idx").on(table.notificationId),
        index("recipients_user_id_idx").on(table.userId),
        index("recipients_email_idx").on(table.email),
        index("recipients_discord_user_id_idx").on(table.discordUserId),
        index("recipients_status_idx").on(table.status),
        index("recipients_channel_idx").on(table.channel),
        index("recipients_job_id_idx").on(table.jobId),

        // Timestamp indexes for analytics
        index("recipients_sent_at_idx").on(table.sentAt),
        index("recipients_created_at_idx").on(table.createdAt),

        // Composite indexes for common queries
        index("recipients_notification_user_idx").on(
            table.notificationId,
            table.userId
        ),
        index("recipients_status_channel_idx").on(table.status, table.channel),
        index("recipients_notification_channel_idx").on(
            table.notificationId,
            table.channel
        ),
        index("recipients_user_channel_idx").on(table.userId, table.channel),

        // Unique constraint: one recipient per notification per channel
        uniqueIndex("recipients_notification_channel_unique").on(
            table.notificationId,
            table.userId,
            table.email,
            table.discordUserId,
            table.channel
        ),

        // Constraint: at least one recipient type must be specified
        check(
            "recipients_at_least_one_type_check",
            sql`(user_id IS NOT NULL OR email IS NOT NULL OR discord_user_id IS NOT NULL)`
        ),
    ]
);
