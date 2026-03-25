import { APPS } from "@gloo-work-portal/constants/db";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getPublishedTeamRuleSections } from "../../functions/team-rule";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const teamRulesRoutes = new Hono<{ Variables: HonoVariables }>();

teamRulesRoutes.get(
    "/team-rules",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.HOUSE_RULES }),
    async (c) => {
        const sections = await getPublishedTeamRuleSections();

        return c.json(
            getSuccessApiResponse(
                { sections },
                "Team rule sections fetched successfully!"
            )
        );
    }
);

export { teamRulesRoutes };
