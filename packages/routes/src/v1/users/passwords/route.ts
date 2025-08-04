import { type GetAllPasswordsApiResponse } from "@gloo-work-portal/api-types";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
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
        const paginationParams = getPaginationParams(c.req);

        const passwords = await getAllPasswordsOfUser(paginationParams, {
            userId: c.req.param("userId"),
        });

        return c.json(
            getSuccessApiResponse(
                passwords,
                "User passwords fetched successfully!"
            ) satisfies GetAllPasswordsApiResponse
        );
    }
);

export { usersPasswordsRoutes };
