import type {
    CreateTimeEntryApiResponse,
    DeleteTimeEntryApiResponse,
    UpdateTimeEntryApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { timeEntryTable } from "@gloo-work-portal/db/schemas";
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
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import {
    createTimeEntry,
    softDeleteTimeEntry,
    updateTimeEntry,
} from "../../functions/time-entry";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

function getNowInTimezone(tz: string) {
    const tzFormatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
    const nowParts = tzFormatter.formatToParts(new Date());
    const getPart = (type: string) =>
        nowParts.find((p) => p.type === type)?.value ?? "0";
    return {
        year: parseInt(getPart("year")),
        month: parseInt(getPart("month")),
        day: parseInt(getPart("day")),
        hour: parseInt(getPart("hour")),
        minute: parseInt(getPart("minute")),
    };
}

function isDayInPast(
    entryYear: number,
    entryMonth: number,
    entryDay: number,
    now: ReturnType<typeof getNowInTimezone>
) {
    return (
        entryYear * 10000 + entryMonth * 100 + entryDay <
        now.year * 10000 + now.month * 100 + now.day
    );
}

function isTimeInPast(
    entryYear: number,
    entryMonth: number,
    entryDay: number,
    hours: number,
    minutes: number,
    now: ReturnType<typeof getNowInTimezone>
) {
    const entryMinutes =
        ((entryYear * 10000 + entryMonth * 100 + entryDay) * 24 + hours) * 60 +
        (minutes || 0);
    const nowMinutes =
        ((now.year * 10000 + now.month * 100 + now.day) * 24 + now.hour) * 60 +
        now.minute;
    return entryMinutes < nowMinutes;
}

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
        const userAppAccess = c.get("userAppAccess");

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

        // Only Time-Manager admins (super admin or app-admin) may create
        // entries on behalf of another user.
        if (
            data.userId !== user.id &&
            userAppAccess !== APP_ACCESS_TYPES.ADMIN
        ) {
            return c.json(
                getErrorApiResponse(
                    "Only admins can create time entries for other users."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Check if time entry is in the past (only for non-admins)
        if (user.type !== USER_TYPES.ADMIN) {
            const now = getNowInTimezone(data.timezone || "UTC");
            const [year, month, day] = data.date.split("-").map(Number);

            if (data.allDay || data.isUnscheduled) {
                if (isDayInPast(year, month, day, now)) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot create time entries in the past. Only admins can create time entries for past dates."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
                }
            } else if (data.startTime) {
                const [hours, minutes] = data.startTime.split(":").map(Number);
                if (isTimeInPast(year, month, day, hours, minutes, now)) {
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
        const userAppAccess = c.get("userAppAccess");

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

        // Only Time-Manager admins (super admin or app-admin) may modify
        // another user's time entry.
        const [existingEntry] = await db
            .select({ userId: timeEntryTable.userId })
            .from(timeEntryTable)
            .where(
                and(
                    eq(timeEntryTable.id, id),
                    eq(timeEntryTable.isDeleted, false)
                )
            );

        if (!existingEntry) {
            return c.json(
                getErrorApiResponse("Time entry not found."),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        const isAdmin = userAppAccess === APP_ACCESS_TYPES.ADMIN;

        if (existingEntry.userId !== user.id && !isAdmin) {
            return c.json(
                getErrorApiResponse(
                    "Only admins can modify time entries that belong to other users."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Block non-admins from re-assigning an entry to a different user
        // via the partial update payload.
        if (
            data.userId !== undefined &&
            data.userId !== existingEntry.userId &&
            !isAdmin
        ) {
            return c.json(
                getErrorApiResponse(
                    "Only admins can re-assign time entries to another user."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Check if updated time entry is in the past (only for non-admins)
        if (user.type !== USER_TYPES.ADMIN && data.date) {
            const now = getNowInTimezone(data.timezone || "UTC");
            const [year, month, day] = data.date.split("-").map(Number);

            if (data.allDay) {
                if (isDayInPast(year, month, day, now)) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot update time entries to the past. Only admins can update time entries to past dates."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
                }
            } else if (data.startTime) {
                const [hours, minutes] = data.startTime.split(":").map(Number);
                if (isTimeInPast(year, month, day, hours, minutes, now)) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot update time entries to the past. Only admins can update time entries to past times."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
                }
            } else {
                // Date changed without startTime — validate at day level
                if (isDayInPast(year, month, day, now)) {
                    return c.json(
                        getErrorApiResponse(
                            "Cannot update time entries to the past. Only admins can update time entries to past dates."
                        ),
                        API_RESPONSE_STATUS_CODES.BAD_REQUEST
                    );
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

timeEntriesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        // Time-Manager admins (super admin or app-admin) may delete any
        // entry; everyone else can delete only their own.
        const isAdmin = userAppAccess === APP_ACCESS_TYPES.ADMIN;

        const [entry, deleteError] = await tryCatch(
            softDeleteTimeEntry(id, user.id, isAdmin)
        );

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                entry,
                "Time entry deleted successfully!"
            ) satisfies DeleteTimeEntryApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { timeEntriesRoutes };
