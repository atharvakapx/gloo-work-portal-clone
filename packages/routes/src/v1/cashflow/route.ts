import type {
    GetCashflowMonthDetailsResponse,
    GetCashflowOverviewResponse,
} from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import {
    getCashflowMonthDetails,
    getCashflowStats,
} from "../../functions/cashflow";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const cashflowRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/cashflow"
);

cashflowRoutes.get(
    "/stats",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.USER, APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const cashflowStats = await getCashflowStats();

        return c.json(
            getSuccessApiResponse(
                cashflowStats,
                "Cashflow stats fetched successfully!"
            ) satisfies GetCashflowOverviewResponse
        );
    }
);

cashflowRoutes.get(
    "/month/:month",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.USER, APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const month = decodeURIComponent(c.req.param("month"));
        const monthDetails = await getCashflowMonthDetails(month);

        return c.json(
            getSuccessApiResponse(
                monthDetails,
                "Cashflow month details fetched successfully!"
            ) satisfies GetCashflowMonthDetailsResponse
        );
    }
);

export { cashflowRoutes };
