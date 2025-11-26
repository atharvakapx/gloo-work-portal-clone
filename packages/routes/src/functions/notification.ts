import { NOTIFICATION_CHANNELS } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    notificationRecipientTable,
    notificationTable,
} from "@gloo-work-portal/db/schemas";
import { and, desc, eq } from "drizzle-orm";

// Select function for notification with recipient details
function getNotificationSelect() {
    return {
        // Recipient info
        id: notificationRecipientTable.id,
        status: notificationRecipientTable.status,
        channel: notificationRecipientTable.channel,
        readAt: notificationRecipientTable.readAt,
        createdAt: notificationRecipientTable.createdAt,

        // Notification content
        notificationId: notificationTable.id,
        type: notificationTable.type,
        title: notificationTable.title,
        description: notificationTable.description,
        link: notificationTable.link,
        metadata: notificationTable.metadata,
    };
}

// Get all in-app notifications for a user
export async function getUserNotifications(userId: string) {
    const notifications = await db
        .select(getNotificationSelect())
        .from(notificationRecipientTable)
        .innerJoin(
            notificationTable,
            eq(notificationRecipientTable.notificationId, notificationTable.id)
        )
        .where(
            and(
                eq(notificationRecipientTable.userId, userId),
                eq(
                    notificationRecipientTable.channel,
                    NOTIFICATION_CHANNELS.IN_APP
                )
            )
        )
        .orderBy(desc(notificationTable.createdAt))
        .limit(50); // Limit to last 50 notifications

    return notifications;
}

// Mark a single notification as read
export async function markNotificationAsRead(
    notificationId: string,
    userId: string
) {
    const [updated] = await db
        .update(notificationRecipientTable)
        .set({
            status: "read",
            readAt: new Date(),
        })
        .where(
            and(
                eq(notificationRecipientTable.id, notificationId),
                eq(notificationRecipientTable.userId, userId),
                eq(
                    notificationRecipientTable.channel,
                    NOTIFICATION_CHANNELS.IN_APP
                )
            )
        )
        .returning();

    return updated;
}

// Mark all notifications as read for a user
export async function markAllNotificationsAsRead(userId: string) {
    const updated = await db
        .update(notificationRecipientTable)
        .set({
            status: "read",
            readAt: new Date(),
        })
        .where(
            and(
                eq(notificationRecipientTable.userId, userId),
                eq(
                    notificationRecipientTable.channel,
                    NOTIFICATION_CHANNELS.IN_APP
                ),
                eq(notificationRecipientTable.status, "delivered")
            )
        )
        .returning();

    return updated;
}

// Get unread count for a user
export async function getUnreadNotificationCount(userId: string) {
    const result = await db
        .select({ count: notificationRecipientTable.id })
        .from(notificationRecipientTable)
        .where(
            and(
                eq(notificationRecipientTable.userId, userId),
                eq(
                    notificationRecipientTable.channel,
                    NOTIFICATION_CHANNELS.IN_APP
                ),
                eq(notificationRecipientTable.status, "delivered")
            )
        );

    return result.length;
}
