import type {
    CreateTimeEntryApiResponse,
    UpdateTimeEntryApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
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
