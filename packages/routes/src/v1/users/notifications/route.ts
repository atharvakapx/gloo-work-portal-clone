import {
    type GetUnreadCountApiResponse,
    type GetUserNotificationsApiResponse,
    type MarkAllNotificationsAsReadApiResponse,
    type MarkNotificationAsReadApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import {
    getUnreadNotificationCount,
    getUserNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from "../../../functions/notification";
import type { HonoVariables } from "../../../types";
import { checkAuthOrRejectUnauthorized } from "../../../utils/auth";

const usersNotificationsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/users/:userId/notifications");

usersNotificationsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    async (c) => {
        const userId = c.req.param("userId");
        const user = c.get("user");

        if (userId !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this user's notifications!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const notifications = await getUserNotifications(userId);

        return c.json(
            getSuccessApiResponse(
                notifications,
                "User notifications fetched successfully!"
            ) satisfies GetUserNotificationsApiResponse
        );
    }
);

usersNotificationsRoutes.get(
    "/unread-count",
    checkAuthOrRejectUnauthorized(),
    async (c) => {
        const userId = c.req.param("userId");
        const user = c.get("user");

        if (userId !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to access this resource!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const count = await getUnreadNotificationCount(userId);

        return c.json(
            getSuccessApiResponse(
                { count },
                "Unread count retrieved successfully!"
            ) satisfies GetUnreadCountApiResponse
        );
    }
);

usersNotificationsRoutes.patch(
    "/:notificationId/read",
    checkAuthOrRejectUnauthorized(),
    async (c) => {
        const userId = c.req.param("userId");
        const notificationId = c.req.param("notificationId");
        const user = c.get("user");

        if (userId !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to update this notification!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const updated = await markNotificationAsRead(notificationId, userId);

        if (!updated) {
            return c.json(
                getErrorApiResponse("Notification not found"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id: notificationId },
                "Notification marked as read"
            ) satisfies MarkNotificationAsReadApiResponse
        );
    }
);

usersNotificationsRoutes.patch(
    "/read-all",
    checkAuthOrRejectUnauthorized(),
    async (c) => {
        const userId = c.req.param("userId");
        const user = c.get("user");

        if (userId !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to update these notifications!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const updated = await markAllNotificationsAsRead(userId);

        return c.json(
            getSuccessApiResponse(
                { count: updated.length },
                "Notifications marked as read successfully!"
            ) satisfies MarkAllNotificationsAsReadApiResponse
        );
    }
);

export { usersNotificationsRoutes };
