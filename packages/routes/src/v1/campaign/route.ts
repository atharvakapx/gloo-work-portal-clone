import type {
    CreateLeadApiResponse,
    GetAllLeadsApiResponse,
    GetLeadByIdApiResponse,
    UpdateLeadApiResponse,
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
import { createCampaignSchema } from "@gloo-work-portal/validators/campaign";
import { Hono } from "hono";
import { createCampaign } from "../../functions/campaign";
import { getAllLeads, getLeadById, updateLead } from "../../functions/lead";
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
        const user = c.get("user");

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

        const [lead, createLeadError] = await tryCatch(createCampaign(data));

        if (createLeadError) {
            const errorMessage = getErrorMessage(createLeadError);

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
                lead,
                "Lead created successfully!"
            ) satisfies CreateLeadApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

campaignsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const leads = await getAllLeads(params);

        return c.json(
            getSuccessApiResponse(
                leads,
                "All leads fetched successfully!"
            ) satisfies GetAllLeadsApiResponse
        );
    }
);

campaignsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();

        const lead = await getLeadById(id);

        if (!lead) {
            return c.json(
                getErrorApiResponse("Lead not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                lead,
                "Lead fetched successfully!"
            ) satisfies GetLeadByIdApiResponse
        );
    }
);

campaignsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(c.req, updateLeadSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateLeadError] = await tryCatch(updateLead({ ...data, id }));

        if (updateLeadError) {
            const errorMessage = getErrorMessage(updateLeadError);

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
                "Lead updated successfully!"
            ) satisfies UpdateLeadApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { campaignsRoutes };
