import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getCashflowStats } from "../../functions/cashflow";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const cashflowRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/cashflow"
);

cashflowRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.USER, APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const cashflowStats = await getCashflowStats();

        return c.json(
            getSuccessApiResponse(
                cashflowStats,
                "Cashflow stats fetched successfully!"
            )
            // ) satisfies GetAllCampaignsApiResponse
        );
    }
);

export { cashflowRoutes };
