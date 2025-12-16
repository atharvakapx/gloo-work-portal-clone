import type {
    CreateCampaignApiResponse,
    GetAllCampaignsApiResponse,
    GetCampaignByIdApiResponse,
    UpdateCampaignApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createCampaignSchema,
    updateCampaignSchema,
} from "@gloo-work-portal/validators/campaign";
import { Hono } from "hono";
import {
    createCampaign,
    getAllCampaigns,
    getCampaignById,
    updateCampaign,
} from "../../functions/campaign";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const campaignsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/campaigns"
);

campaignsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.POOF_TRACKER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { data, error } = await validateReqBody(
            c.req,
            createCampaignSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [campaign, createCampaignError] = await tryCatch(
            createCampaign(data)
        );

        if (createCampaignError) {
            const errorMessage = getErrorMessage(createCampaignError);

            if (errorMessage.includes("Upload not found!")) {
                return c.json(
                    getErrorApiResponse("File not uploaded!"),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                campaign,
                "Campaign created successfully!"
            ) satisfies CreateCampaignApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

campaignsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.POOF_TRACKER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const campaigns = await getAllCampaigns(params);

        return c.json(
            getSuccessApiResponse(
                campaigns,
                "All leads fetched successfully!"
            ) satisfies GetAllCampaignsApiResponse
        );
    }
);

campaignsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.POOF_TRACKER,
    }),
    async (c) => {
        const { id } = c.req.param();

        const campaign = await getCampaignById(id);

        if (!campaign) {
            return c.json(
                getErrorApiResponse("Campaign not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                campaign,
                "Campaign fetched successfully!"
            ) satisfies GetCampaignByIdApiResponse
        );
    }
);

campaignsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.POOF_TRACKER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateCampaignSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const user = c.get("user");

        const [, updateCampaignError] = await tryCatch(
            updateCampaign({ ...data, id }, user.id)
        );

        if (updateCampaignError) {
            const errorMessage = getErrorMessage(updateCampaignError);

            if (errorMessage.includes("Upload not found!")) {
                return c.json(
                    getErrorApiResponse("File not uploaded!"),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Campaign updated successfully!"
            ) satisfies UpdateCampaignApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { campaignsRoutes };
