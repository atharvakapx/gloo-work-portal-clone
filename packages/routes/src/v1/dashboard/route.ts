import type {
    GetAdminDashboardSummaryApiResponse,
    GetDashboardSummaryApiResponse,
    GetTeamCapacityApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { tryCatch } from "@gloo-work-portal/utils/general";
import { Hono } from "hono";
import {
    getAdminDashboardSummary,
    getDashboardSummary,
    getTeamCapacity,
} from "../../functions/dashboard";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const userDashboardRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/users/:userId/dashboard-summary");

userDashboardRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.DASHBOARD }),
    async (c) => {
        const userId = c.req.param("userId");
        const user = c.get("user");

        if (userId !== user.id && user.type !== USER_TYPES.ADMIN) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this dashboard!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const isAdmin = user.type === USER_TYPES.ADMIN;
        const [summary, error] = await tryCatch(
            getDashboardSummary(userId, isAdmin)
        );

        if (error) {
            return c.json(
                getErrorApiResponse(
                    "Failed to load dashboard summary. Please try again."
                ),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                summary,
                "Dashboard summary fetched successfully!"
            ) satisfies GetDashboardSummaryApiResponse
        );
    }
);

const adminDashboardRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/dashboard");

adminDashboardRoutes.get(
    "/admin-summary",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.DASHBOARD,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const [summary, error] = await tryCatch(getAdminDashboardSummary());

        if (error) {
            return c.json(
                getErrorApiResponse(
                    "Failed to load admin dashboard. Please try again."
                ),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                summary,
                "Admin dashboard summary fetched successfully!"
            ) satisfies GetAdminDashboardSummaryApiResponse
        );
    }
);

adminDashboardRoutes.get(
    "/team-capacity",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.DASHBOARD }),
    async (c) => {
        const startDate = c.req.query("startDate");
        const endDate = c.req.query("endDate");
        const period = c.req.query("period");

        if (!startDate || !endDate) {
            return c.json(
                getErrorApiResponse(
                    "startDate and endDate query parameters are required!"
                ),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (
            !dateRegex.test(startDate) ||
            !dateRegex.test(endDate) ||
            isNaN(Date.parse(startDate)) ||
            isNaN(Date.parse(endDate)) ||
            startDate > endDate
        ) {
            return c.json(
                getErrorApiResponse(
                    "Invalid date format. Use YYYY-MM-DD and ensure startDate <= endDate."
                ),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [capacity, error] = await tryCatch(
            getTeamCapacity(startDate, endDate, period)
        );

        if (error) {
            return c.json(
                getErrorApiResponse(
                    "Failed to load team capacity. Please try again."
                ),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");
        const isAdmin =
            user.type === USER_TYPES.ADMIN ||
            userAppAccess === APP_ACCESS_TYPES.ADMIN;

        const result = isAdmin
            ? capacity
            : {
                  departments: capacity.departments.map((dept) => ({
                      ...dept,
                      members: [],
                  })),
                  unassigned: [],
              };

        return c.json(
            getSuccessApiResponse(
                result,
                "Team capacity fetched successfully!"
            ) satisfies GetTeamCapacityApiResponse
        );
    }
);

export { adminDashboardRoutes, userDashboardRoutes };
