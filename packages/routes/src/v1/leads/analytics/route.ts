import type { GetLeadAnalyticsApiResponse } from "@gloo-work-portal/api-types";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getLeadAnalytics } from "../../../functions/lead";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const leadAnalyticsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/lead/analytics"
);

leadAnalyticsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);
        const analytics = await getLeadAnalytics(params);

        return c.json(
            getSuccessApiResponse(
                analytics,
                "Lead analytics fetched successfully!"
            ) satisfies GetLeadAnalyticsApiResponse
        );
    }
);

export { leadAnalyticsRoutes };
