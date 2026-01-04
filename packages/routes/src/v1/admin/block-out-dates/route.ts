import type {
    CreateBlockOutDateApiResponse,
    DeleteBlockOutDateApiResponse,
    GetBlockOutDatesApiResponse,
    UpdateBlockOutDateApiResponse,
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
    createBlockOutDateSchema,
    updateBlockOutDateSchema,
} from "@gloo-work-portal/validators/leave";
import { Hono } from "hono";
import {
    createBlockOutDate,
    deleteBlockOutDate,
    getBlockOutDates,
    updateBlockOutDate,
} from "../../../functions/leave";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const adminBlockOutDatesRoutes = new Hono<{ Variables: HonoVariables }>();

adminBlockOutDatesRoutes.get(
    "/admin/block-out-dates",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const yearParam = c.req.query("year");
        const parsedYear = yearParam ? parseInt(yearParam, 10) : undefined;

        if (
            yearParam &&
            (parsedYear === undefined || Number.isNaN(parsedYear))
        ) {
            return c.json(getErrorApiResponse("Invalid year parameter"), 400);
        }

        const blockOutDates = await getBlockOutDates(parsedYear);

        return c.json(
            getSuccessApiResponse(
                blockOutDates,
                "Block out dates fetched successfully!"
            ) satisfies GetBlockOutDatesApiResponse
        );
    }
);

adminBlockOutDatesRoutes.post(
    "/admin/block-out-dates",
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
            createBlockOutDateSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, createError] = await tryCatch(
            createBlockOutDate({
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
                "Block out date created successfully!"
            ) satisfies CreateBlockOutDateApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

adminBlockOutDatesRoutes.patch(
    "/admin/block-out-dates/:id",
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
            updateBlockOutDateSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updateBlockOutDate({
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
                "Block out date updated successfully!"
            ) satisfies UpdateBlockOutDateApiResponse
        );
    }
);

adminBlockOutDatesRoutes.delete(
    "/admin/block-out-dates/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [result, deleteError] = await tryCatch(deleteBlockOutDate(id));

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
                "Block out date deleted successfully!"
            ) satisfies DeleteBlockOutDateApiResponse
        );
    }
);

export { adminBlockOutDatesRoutes };
