import type {
    CreatePublicHolidayApiResponse,
    DeletePublicHolidayApiResponse,
    GetPublicHolidaysApiResponse,
    UpdatePublicHolidayApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    ALL_REGIONS_VALUE,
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
    createPublicHolidaySchema,
    updatePublicHolidaySchema,
} from "@gloo-work-portal/validators/leave";
import { Hono } from "hono";
import {
    createPublicHoliday,
    createPublicHolidaysForAllRegions,
    deletePublicHoliday,
    getPublicHolidays,
    updatePublicHoliday,
} from "../../../functions/leave";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const adminPublicHolidaysRoutes = new Hono<{ Variables: HonoVariables }>();

adminPublicHolidaysRoutes.get(
    "/admin/public-holidays",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const yearParam = c.req.query("year");
        const country = c.req.query("country");
        const parsedYear = yearParam ? parseInt(yearParam, 10) : null;

        if (yearParam && (parsedYear === null || Number.isNaN(parsedYear))) {
            return c.json(getErrorApiResponse("Invalid year parameter"), 400);
        }

        const year = parsedYear ?? new Date().getFullYear();
        const holidays = await getPublicHolidays(year, country);

        return c.json(
            getSuccessApiResponse(
                holidays,
                "Public holidays fetched successfully!"
            ) satisfies GetPublicHolidaysApiResponse
        );
    }
);

adminPublicHolidaysRoutes.post(
    "/admin/public-holidays",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createPublicHolidaySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const isAllRegions = data.country === ALL_REGIONS_VALUE;

        if (isAllRegions) {
            const [result, createError] = await tryCatch(
                createPublicHolidaysForAllRegions({
                    name: data.name,
                    date: data.date,
                    createdBy: user.id,
                })
            );

            if (createError) {
                const errorMessage = getErrorMessage(createError);

                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            const message =
                result.skippedCount > 0
                    ? `Created ${result.createdCount} holidays (${result.skippedCount} skipped - already exist)`
                    : `Created ${result.createdCount} holidays for all regions`;

            return c.json(
                getSuccessApiResponse(
                    { id: result.createdIds[0] },
                    message
                ) satisfies CreatePublicHolidayApiResponse,
                API_RESPONSE_STATUS_CODES.CREATED
            );
        }

        const [result, createError] = await tryCatch(
            createPublicHoliday({
                ...data,
                createdBy: user.id,
            })
        );

        if (createError) {
            const errorMessage = getErrorMessage(createError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Public holiday created successfully!"
            ) satisfies CreatePublicHolidayApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

adminPublicHolidaysRoutes.patch(
    "/admin/public-holidays/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updatePublicHolidaySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updatePublicHoliday({
                ...data,
                id,
            })
        );

        if (updateError) {
            const errorMessage = getErrorMessage(updateError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Public holiday updated successfully!"
            ) satisfies UpdatePublicHolidayApiResponse
        );
    }
);

adminPublicHolidaysRoutes.delete(
    "/admin/public-holidays/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [result, deleteError] = await tryCatch(deletePublicHoliday(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Public holiday deleted successfully!"
            ) satisfies DeletePublicHolidayApiResponse
        );
    }
);

export { adminPublicHolidaysRoutes };
