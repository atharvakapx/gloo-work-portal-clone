import type {
    GetAllCashflowInvoicesApiResponse,
    GetCashflowMonthDetailsResponse,
    GetCashflowOverviewResponse,
} from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import {
    getAllInvoices,
    getCashflowMonthDetails,
    getCashflowStats,
    getCashflowStatsForDateRange,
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
        const yearStr = c.req.query("year");
        const year = yearStr ? Number(yearStr) : undefined;

        if (year !== undefined && (isNaN(year) || year < 1900 || year > 2100)) {
            return c.json(
                {
                    success: false,
                    message: "Invalid year. Must be a valid 4-digit year.",
                },
                400
            );
        }

        const cashflowStats = await getCashflowStats(year);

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

cashflowRoutes.get(
    "/range",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.USER, APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const startDateStr = c.req.query("startDate");
        const endDateStr = c.req.query("endDate");

        if (!startDateStr || !endDateStr) {
            return c.json(
                {
                    success: false,
                    message:
                        "startDate and endDate query parameters are required",
                },
                400
            );
        }

        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            return c.json(
                {
                    success: false,
                    message: "Invalid date format. Use YYYY-MM-DD",
                },
                400
            );
        }

        const dateRangeDetails = await getCashflowStatsForDateRange(
            startDate,
            endDate
        );

        return c.json(
            getSuccessApiResponse(
                dateRangeDetails,
                "Cashflow date range details fetched successfully!"
            ) satisfies GetCashflowMonthDetailsResponse
        );
    }
);

cashflowRoutes.get(
    "/invoices",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);
        const status = c.req.query("status");

        const result = await getAllInvoices(params, status);

        return c.json(
            getSuccessApiResponse(
                result,
                "All invoices fetched successfully!"
            ) satisfies GetAllCashflowInvoicesApiResponse
        );
    }
);

export { cashflowRoutes };
