import type {
    CreateQuotationApiResponse,
    GetAllQuotationsApiResponse,
    GetQuotationByIdApiResponse,
    GetQuotationProjectDetailApiResponse,
    UpdateQuotationApiResponse,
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
    createQuotationSchema,
    updateQuotationSchema,
} from "@gloo-work-portal/validators/quotation";
import { Hono } from "hono";
import {
    createQuotation,
    getAllQuotations,
    getProjectForQuotation,
    getQuotationById,
    updateQuotation,
} from "../../functions/quotation";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const quotationsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/quotations"
);

quotationsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createQuotationSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [quotation, createQuotationError] = await tryCatch(
            createQuotation({ ...data, createdBy: user.id })
        );

        if (createQuotationError) {
            const errorMessage = getErrorMessage(createQuotationError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                quotation,
                "Quotation created successfully!"
            ) satisfies CreateQuotationApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

quotationsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const quotations = await getAllQuotations(params);

        return c.json(
            getSuccessApiResponse(
                quotations,
                "All quotations fetched successfully!"
            ) satisfies GetAllQuotationsApiResponse
        );
    }
);

quotationsRoutes.get(
    "/projects/:projectId",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const { projectId } = c.req.param();

        const project = await getProjectForQuotation(projectId);

        if (!project) {
            return c.json(
                getErrorApiResponse("Project not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                project,
                "Project fetched successfully!"
            ) satisfies GetQuotationProjectDetailApiResponse
        );
    }
);

quotationsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateQuotationSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, statusError] = await tryCatch(updateQuotation(id, data));

        if (statusError) {
            const errorMessage = getErrorMessage(statusError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Quotation updated successfully!"
            ) satisfies UpdateQuotationApiResponse
        );
    }
);

quotationsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const { id } = c.req.param();

        const quotation = await getQuotationById(id);

        if (!quotation) {
            return c.json(
                getErrorApiResponse("Quotation not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                quotation,
                "Quotation fetched successfully!"
            ) satisfies GetQuotationByIdApiResponse
        );
    }
);

export { quotationsRoutes };
