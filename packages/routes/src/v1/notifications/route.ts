import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import {
    getUnreadNotificationCount,
    getUserNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from "../../functions/notification";
import type { HonoVariables } from "../../types";

export const notificationRoutes = new Hono<{ Variables: HonoVariables }>();

// GET /notifications - Get all notifications for current user
notificationRoutes.get("/", async (c) => {
    const user = c.get("user");

    if (!user) {
        return c.json(
            {
                success: false,
                message: "Unauthorized",
            },
            401
        );
    }

    const notifications = await getUserNotifications(user.id);

    return c.json(
        getSuccessApiResponse(
            notifications,
            "Notifications retrieved successfully"
        )
    );
});

// GET /notifications/unread-count - Get unread notification count
notificationRoutes.get("/unread-count", async (c) => {
    const user = c.get("user");

    if (!user) {
        return c.json(
            {
                success: false,
                message: "Unauthorized",
            },
            401
        );
    }

    const count = await getUnreadNotificationCount(user.id);

    return c.json(
        getSuccessApiResponse(count, "Unread count retrieved successfully")
    );
});

// PATCH /notifications/:id/read - Mark a notification as read
notificationRoutes.patch("/:id/read", async (c) => {
    const user = c.get("user");
    const notificationId = c.req.param("id");

    if (!user) {
        return c.json(
            {
                success: false,
                message: "Unauthorized",
            },
            401
        );
    }

    const updated = await markNotificationAsRead(notificationId, user.id);

    if (!updated) {
        return c.json(
            {
                success: false,
                message: "Notification not found or already read",
            },
            404
        );
    }

    return c.json(getSuccessApiResponse(null, "Notification marked as read"));
});

// PATCH /notifications/read-all - Mark all notifications as read
notificationRoutes.patch("/read-all", async (c) => {
    const user = c.get("user");

    if (!user) {
        return c.json(
            {
                success: false,
                message: "Unauthorized",
            },
            401
        );
    }

    const updated = await markAllNotificationsAsRead(user.id);

    return c.json(
        getSuccessApiResponse(
            updated.length,
            `${updated.length} notifications marked as read`
        )
    );
});
