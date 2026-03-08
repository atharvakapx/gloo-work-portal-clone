import type {
    CreateTimeEntryApiResponse,
    UpdateTimeEntryApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createTimeEntrySchema,
    updateTimeEntrySchema,
} from "@gloo-work-portal/validators/time-entry";
import { Hono } from "hono";
import { createTimeEntry, updateTimeEntry } from "../../functions/time-entry";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const timeEntriesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/time-entries"
);

timeEntriesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createTimeEntrySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        // Check if time entry is in the past (only for non-admins)
        // Skip time-based check for unscheduled entries (no startTime)
        if (user.type !== USER_TYPES.ADMIN) {
            // Get current time in the user's timezone to avoid server/client timezone mismatch
            const userTz = data.timezone || "UTC";
            const nowInUserTz = new Date(
                new Date().toLocaleString("en-US", { timeZone: userTz })
            );
            const entryDate = new Date(data.date);

            // Only check time if startTime is provided (not unscheduled)
            if (data.startTime) {
                const [hours, minutes] = data.startTime.split(":").map(Number);
                entryDate.setHours(hours, minutes || 0, 0, 0);
            }

            if (data.allDay || data.isUnscheduled) {
                const entryDateOnly = new Date(entryDate);
                entryDateOnly.setHours(0, 0, 0, 0);
                const today = new Date(nowInUserTz);
                today.setHours(0, 0, 0, 0);

                if (entryDateOnly < today) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot create time entries in the past. Only admins can create time entries for past dates."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
                }
            } else {
                if (entryDate < nowInUserTz) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot create time entries in the past. Only admins can create time entries for past times."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
                }
            }
        }

        const [entry, createEntryError] = await tryCatch(
            createTimeEntry({ ...data, submittedBy: user.id })
        );

        if (createEntryError) {
            const errorMessage = getErrorMessage(createEntryError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                entry,
                "Time entry created successfully!"
            ) satisfies CreateTimeEntryApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

timeEntriesRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            updateTimeEntrySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        // Check if updated time entry is in the past (only for non-admins)
        if (user.type !== USER_TYPES.ADMIN && (data.date || data.startTime)) {
            if (data.date && data.startTime) {
                // Get current time in the user's timezone to avoid server/client timezone mismatch
                const userTz = data.timezone || "UTC";
                const nowInUserTz = new Date(
                    new Date().toLocaleString("en-US", { timeZone: userTz })
                );
                const entryDate = new Date(data.date);
                const [hours, minutes] = data.startTime.split(":").map(Number);
                entryDate.setHours(hours, minutes || 0, 0, 0);

                const allDay = data.allDay !== undefined ? data.allDay : false;

                if (allDay) {
                    const entryDateOnly = new Date(entryDate);
                    entryDateOnly.setHours(0, 0, 0, 0);
                    const today = new Date(nowInUserTz);
                    today.setHours(0, 0, 0, 0);

                    if (entryDateOnly < today) {
                        return c.json(
                            getErrorApiResponse(
                                "Cannot update time entries to the past. Only admins can update time entries to past dates."
                            ),
                            API_RESPONSE_STATUS_CODES.BAD_REQUEST
                        );
                    }
                } else {
                    if (entryDate < nowInUserTz) {
                        return c.json(
                            getErrorApiResponse(
                                "Cannot update time entries to the past. Only admins can update time entries to past times."
                            ),
                            API_RESPONSE_STATUS_CODES.BAD_REQUEST
                        );
                    }
                }
            }
        }

        const [entry, updateEntryError] = await tryCatch(
            updateTimeEntry({ ...data, id })
        );

        if (updateEntryError) {
            const errorMessage = getErrorMessage(updateEntryError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                entry,
                "Time entry updated successfully!"
            ) satisfies UpdateTimeEntryApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { timeEntriesRoutes };
