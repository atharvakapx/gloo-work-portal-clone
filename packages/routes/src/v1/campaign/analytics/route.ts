import type { GetCampaignStatsApiResponse } from "@gloo-work-portal/api-types";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getCampaignStats } from "../../../functions/campaign";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const campaignStatsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/campaign/stats");

campaignStatsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.POOF_TRACKER,
        allowedAccessTypes: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);
        const stats = await getCampaignStats(params);

        return c.json(
            getSuccessApiResponse(
                stats,
                "Campaign stats fetched successfully!"
            ) satisfies GetCampaignStatsApiResponse
        );
    }
);

export { campaignStatsRoutes };
