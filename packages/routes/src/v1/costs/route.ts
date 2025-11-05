import type {
    CreateCostApiResponse,
    DeleteCostApiResponse,
    GetAllCostsApiResponse,
    GetCostByIdApiResponse,
    UpdateCostApiResponse,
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
    createCostSchema,
    updateCostSchema,
} from "@gloo-work-portal/validators/cost";
import { Hono } from "hono";
import {
    createCost,
    deleteCost,
    getAllCosts,
    getCostById,
    updateCost,
} from "../../functions/cost";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const costsRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/costs");

costsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(c.req, createCostSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [cost, createCostError] = await tryCatch(
            createCost({ ...data, submittedBy: user.id })
        );

        if (createCostError) {
            const errorMessage = getErrorMessage(createCostError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                cost,
                "Cost created successfully!"
            ) satisfies CreateCostApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

costsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const costs = await getAllCosts(params);

        return c.json(
            getSuccessApiResponse(
                costs,
                "All costs fetched successfully!"
            ) satisfies GetAllCostsApiResponse
        );
    }
);

costsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const cost = await getCostById(id);

        if (!cost) {
            return c.json(
                getErrorApiResponse("Cost not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                cost,
                "Cost fetched successfully!"
            ) satisfies GetCostByIdApiResponse
        );
    }
);

costsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(c.req, updateCostSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateCostError] = await tryCatch(updateCost({ ...data, id }));

        if (updateCostError) {
            const errorMessage = getErrorMessage(updateCostError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Cost updated successfully!"
            ) satisfies UpdateCostApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

costsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CASHFLOW_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteCost(id));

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
                "Cost deleted successfully!"
            ) satisfies DeleteCostApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { costsRoutes };
