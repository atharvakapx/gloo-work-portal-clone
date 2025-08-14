import type { UpdateUserAccessApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createAppAccessSchema } from "@gloo-work-portal/validators/app-access";
import { Hono } from "hono";
import { updateUserAccess } from "../../../functions/access";
import type { HonoVariables } from "../../../types";
import { checkAuthOrRejectUnauthorized } from "../../../utils/auth";

const userAccessRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/users/:userId/access"
);

userAccessRoutes.patch(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const userId = c.req.param("userId");

        const { data, error } = await validateReqBody(
            c.req,
            createAppAccessSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [userAccess, updateUserAccessError] = await tryCatch(
            updateUserAccess({ ...data, userId })
        );

        if (updateUserAccessError) {
            const errorMessage = getErrorMessage(updateUserAccessError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id: userAccess },
                "App access created successfully!"
            ) satisfies UpdateUserAccessApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { userAccessRoutes };
