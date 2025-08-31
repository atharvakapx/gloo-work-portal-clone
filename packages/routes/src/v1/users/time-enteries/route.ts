import { type GetAllProjectsApiResponse } from "@gloo-work-portal/api-types";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllTimeEnteriesOfUser } from "../../../functions/time-entry";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersTimeEnteriesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/users/:userId/time-enteries");

usersTimeEnteriesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const enteries = await getAllTimeEnteriesOfUser(params, {
            userId: c.req.param("userId"),
        });

        return c.json(
            getSuccessApiResponse(
                enteries,
                "Time enteries fetched successfully!"
            ) satisfies GetAllProjectsApiResponse
        );
    }
);

export { usersTimeEnteriesRoutes };
