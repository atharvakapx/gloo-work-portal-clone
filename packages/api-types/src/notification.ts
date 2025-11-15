import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import type {
    NotificationChannelValue,
    NotificationTypeValue,
} from "@gloo-work-portal/types/db";

export type Notification = {
    id: string;
    status: "pending" | "sent" | "failed" | "delivered" | "read";
    channel: NotificationChannelValue;
    readAt: Date | null;
    createdAt: Date;

    // Notification content
    notificationId: string;
    type: NotificationTypeValue;
    title: string;
    description: string | null;
    link: string | null;
    metadata: Record<string, unknown> | null;
};

// API Response Types
export type GetUserNotificationsApiResponse = ApiResponseSuccess<
    Notification[]
>;

export type MarkNotificationAsReadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type MarkAllNotificationsAsReadApiResponse = ApiResponseSuccess<{
    count: number;
}>;

export type GetUnreadCountApiResponse = ApiResponseSuccess<{ count: number }>;
