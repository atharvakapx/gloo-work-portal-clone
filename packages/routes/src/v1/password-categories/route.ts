import type {
    CreatePasswordCategoryApiResponse,
    GetAllPasswordCategoriesApiResponse,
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
import { createPasswordCategorySchema } from "@gloo-work-portal/validators/password-category";
import { Hono } from "hono";
import {
    createPasswordCategory,
    getAllPasswordCategories,
} from "../../functions/password-category";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const passwordCategoriesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/password-categories");

passwordCategoriesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createPasswordCategorySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [category, createCategoryError] = await tryCatch(
            createPasswordCategory({ ...data, createdBy: user.id })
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
                "Password Category created successfully!"
            ) satisfies CreatePasswordCategoryApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

passwordCategoriesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const categories = await getAllPasswordCategories(params);

        if (!categories) {
            return c.json(
                getErrorApiResponse("Password categories not found!!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                categories,
                "All password categories fetched successfully!"
            ) satisfies GetAllPasswordCategoriesApiResponse
        );
    }
);

export { passwordCategoriesRoutes };
