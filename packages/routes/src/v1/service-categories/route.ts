import type {
    CreateServiceCategoryApiResponse,
    DeleteServiceCategoryApiResponse,
    GetAllServiceCategoriesApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createServiceCategorySchema } from "@gloo-work-portal/validators/service-category";
import { Hono } from "hono";
import {
    createServiceCategory,
    deleteServiceCategory,
    getAllServiceCategories,
} from "../../functions/service-category";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const serviceCategoriesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/service-categories");

serviceCategoriesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createServiceCategorySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [category, createCategoryError] = await tryCatch(
            createServiceCategory({ ...data, createdBy: user.id })
        );

        if (createCategoryError) {
            const errorMessage = getErrorMessage(createCategoryError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                category,
                "Service category created successfully!"
            ) satisfies CreateServiceCategoryApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

serviceCategoriesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const serviceCategories = await getAllServiceCategories(params);

        return c.json(
            getSuccessApiResponse(
                serviceCategories,
                "All service categories fetched successfully!"
            ) satisfies GetAllServiceCategoriesApiResponse
        );
    }
);

serviceCategoriesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteServiceCategory(id));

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
                "Service category deleted successfully!"
            ) satisfies DeleteServiceCategoryApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { serviceCategoriesRoutes };
