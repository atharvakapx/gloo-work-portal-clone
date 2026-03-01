import type {
    CreateCampaignApiResponse,
    GetAllCampaignsApiResponse,
    GetCampaignByIdApiResponse,
    UpdateCampaignApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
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
    validateCampaignBilledAmount,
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

        // Validate billedAmount doesn't exceed project's total invoices
        const validation = await validateCampaignBilledAmount(
            data.projectId,
            data.billedAmount
        );

        if (!validation.valid) {
            return c.json(
                getErrorApiResponse(
                    `Campaign billed amount ($${data.billedAmount.toFixed(2)}) exceeds project total invoices ($${validation.totalInvoices.toFixed(2)})`
                ),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const user = c.get("user");

        const [campaign, createCampaignError] = await tryCatch(
            createCampaign({ ...data, createdBy: user.id })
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
    }),
    async (c) => {
        const params = getRequestParams(c.req);
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        // Regular users can only see their own campaigns
        const isAdmin =
            user.type === USER_TYPES.ADMIN ||
            userAppAccess === APP_ACCESS_TYPES.ADMIN;

        const campaigns = await getAllCampaigns(
            params,
            isAdmin ? undefined : { createdBy: user.id }
        );

        return c.json(
            getSuccessApiResponse(
                campaigns,
                "All campaigns fetched successfully!"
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
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const campaign = await getCampaignById(id);

        if (!campaign) {
            return c.json(
                getErrorApiResponse("Campaign not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Regular users can only view their own campaigns
        const isAdmin =
            user.type === USER_TYPES.ADMIN ||
            userAppAccess === APP_ACCESS_TYPES.ADMIN;

        if (!isAdmin && campaign.createdBy?.id !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You are not allowed to access this resource."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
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
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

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

        // Check ownership for non-admin users
        const campaign = await getCampaignById(id);
        if (!campaign) {
            return c.json(
                getErrorApiResponse("Campaign not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        const isAdmin =
            user.type === USER_TYPES.ADMIN ||
            userAppAccess === APP_ACCESS_TYPES.ADMIN;

        if (!isAdmin && campaign.createdBy?.id !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You are not allowed to edit this campaign."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Validate billedAmount if it's being updated
        if (data.billedAmount !== undefined) {
            const validation = await validateCampaignBilledAmount(
                campaign.project.id,
                data.billedAmount
            );

            if (!validation.valid) {
                return c.json(
                    getErrorApiResponse(
                        `Campaign billed amount ($${data.billedAmount.toFixed(2)}) exceeds project total invoices ($${validation.totalInvoices.toFixed(2)})`
                    ),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }
        }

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
