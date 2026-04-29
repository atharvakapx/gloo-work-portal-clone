import type { GetTimeManagerAdminUsersApiResponse } from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getUsersWithAppAccess } from "../../../functions/user";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const adminTimeManagerRoutes = new Hono<{ Variables: HonoVariables }>();

adminTimeManagerRoutes.get(
    "/admin/time-manager/users",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const users = await getUsersWithAppAccess(APPS.TIME_MANAGER);

        return c.json(
            getSuccessApiResponse(
                { users },
                "Time Manager users fetched successfully!"
            ) satisfies GetTimeManagerAdminUsersApiResponse
        );
    }
);

export { adminTimeManagerRoutes };
