import { type GetAllPasswordsApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getPaginationParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllPasswordsOfUser } from "../../../functions/password";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersPasswordsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/users/:userId/passwords"
);

usersPasswordsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const user = c.get("user");
        const userId = c.req.param("userId");

        if (user.type === USER_TYPES.USER && user.id !== userId) {
            return c.json(
                getErrorApiResponse("You're not authorized!"),
                API_RESPONSE_STATUS_CODES.UNAUTHORIZED
            );
        }

        const paginationParams = getPaginationParams(c.req);

        const passwords = await getAllPasswordsOfUser(paginationParams, {
            userId,
        });

        if (!passwords) {
            return c.json(
                getErrorApiResponse("Passwords not found!!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                passwords,
                "User passwords fetched successfully!"
            ) satisfies GetAllPasswordsApiResponse
        );
    }
);

export { usersPasswordsRoutes };
