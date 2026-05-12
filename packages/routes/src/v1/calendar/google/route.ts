import type { ConnectGoogleCalendarApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { connectCalendarSchema } from "@gloo-work-portal/validators/calendar";
import { Hono } from "hono";
import { connectGoogleCalendar } from "../../../functions/calendar";
import {
    disconnectGoogleCalendar,
    enqueueGoogleCalendarPull,
    getGoogleCalendarStatus,
} from "../../../functions/google-calendar";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const calendarGoogleRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/calendar/google"
);

calendarGoogleRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
    }),
    async (c) => {
        const { data, error } = await validateReqBody(
            c.req,
            connectCalendarSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, connectError] = await tryCatch(
            connectGoogleCalendar({ ...data, userId: c.get("user").id })
        );

        if (connectError) {
            const errorMessage = getErrorMessage(connectError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { connected: true },
                "Google Calendar connected successfully!"
            ) satisfies ConnectGoogleCalendarApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

calendarGoogleRoutes.delete(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
    }),
    async (c) => {
        const [result, error] = await tryCatch(
            disconnectGoogleCalendar(c.get("user").id)
        );

        if (error) {
            return c.json(
                getErrorApiResponse(getErrorMessage(error)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Google Calendar disconnected successfully!"
            ),
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

calendarGoogleRoutes.get(
    "/status",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
    }),
    async (c) => {
        const [status, error] = await tryCatch(
            getGoogleCalendarStatus(c.get("user").id)
        );

        if (error) {
            return c.json(
                getErrorApiResponse(getErrorMessage(error)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                status,
                "Google Calendar status fetched successfully!"
            ),
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

// Manual sync trigger — enqueues a pull job for the current user immediately.
// Useful when webhook delivery is broken (e.g. ngrok URL went stale) or when
// debugging the pull pipeline in isolation. Mirrors what the hourly poll-
// fallback cron does, but on demand.
calendarGoogleRoutes.post(
    "/sync-now",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
    }),
    async (c) => {
        const userId = c.get("user").id;
        const [, error] = await tryCatch(enqueueGoogleCalendarPull(userId));

        if (error) {
            return c.json(
                getErrorApiResponse(getErrorMessage(error)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { enqueued: true },
                "Google Calendar pull enqueued"
            ),
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { calendarGoogleRoutes };
