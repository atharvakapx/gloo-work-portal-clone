import type {
    CreateLeadApiResponse,
    DeleteLeadApiResponse,
    GetAllLeadsApiResponse,
    GetArchivedLeadsApiResponse,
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
import {
    createLeadSchema,
    updateLeadSchema,
} from "@gloo-work-portal/validators/lead";
import { Hono } from "hono";
import {
    createLead,
    deleteLead,
    getAllLeads,
    getArchivedLeads,
    getLeadById,
    updateLead,
} from "../../functions/lead";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const leadsRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/leads");

leadsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(c.req, createLeadSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [lead, createLeadError] = await tryCatch(
            createLead({ ...data, submittedBy: user.id })
        );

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

leadsRoutes.get(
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

leadsRoutes.get(
    "/archived",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const leads = await getArchivedLeads(params);

        return c.json(
            getSuccessApiResponse(
                leads,
                "Archived leads fetched successfully!"
            ) satisfies GetArchivedLeadsApiResponse
        );
    }
);

leadsRoutes.get(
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

leadsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const { data, error } = await validateReqBody(c.req, updateLeadSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateLeadError] = await tryCatch(
            updateLead({ ...data, id }, user.id)
        );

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

leadsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SALES_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteLead(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Lead deleted successfully!"
            ) satisfies DeleteLeadApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { leadsRoutes };
