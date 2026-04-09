import type {
    CreateTaskTemplateCategoryApiResponse,
    DeleteTaskTemplateCategoryApiResponse,
    GetAllTaskTemplateCategoriesApiResponse,
    GetSearchTaskTemplateCategoriesApiResponse,
    UpdateTaskTemplateCategoryApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createTaskTemplateCategorySchema,
    updateTaskTemplateCategorySchema,
} from "@gloo-work-portal/validators/task-template-category";
import { Hono } from "hono";
import {
    createTaskTemplateCategory,
    deleteTaskTemplateCategory,
    getAllTaskTemplateCategories,
    searchTaskTemplateCategoriesByName,
    updateTaskTemplateCategory,
} from "../../functions/task-template-category";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const taskTemplateCategoriesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/task-template-categories");

// Create category - PM Admin + Master Admin only
taskTemplateCategoriesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createTaskTemplateCategorySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [category, createCategoryError] = await tryCatch(
            createTaskTemplateCategory({ ...data, createdBy: user.id })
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
                "Task template category created successfully!"
            ) satisfies CreateTaskTemplateCategoryApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

// Search categories - Any PM user
taskTemplateCategoriesRoutes.get(
    "/search",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const q = c.req.query("q") ?? "";

        const [categories, searchError] = await tryCatch(
            searchTaskTemplateCategoriesByName(q)
        );

        if (searchError) {
            const errorMessage = getErrorMessage(searchError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                categories,
                "Task template categories fetched successfully!"
            ) satisfies GetSearchTaskTemplateCategoriesApiResponse
        );
    }
);

// List categories - Any PM user
taskTemplateCategoriesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const [categories, getCategoriesError] = await tryCatch(
            getAllTaskTemplateCategories(params)
        );

        if (getCategoriesError) {
            const errorMessage = getErrorMessage(getCategoriesError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                categories,
                "All task template categories fetched successfully!"
            ) satisfies GetAllTaskTemplateCategoriesApiResponse
        );
    }
);

// Update category - PM Admin + Master Admin only
taskTemplateCategoriesRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateTaskTemplateCategorySchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [category, updateCategoryError] = await tryCatch(
            updateTaskTemplateCategory({ ...data, id })
        );

        if (updateCategoryError) {
            const errorMessage = getErrorMessage(updateCategoryError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                category,
                "Task template category updated successfully!"
            ) satisfies UpdateTaskTemplateCategoryApiResponse
        );
    }
);

// Delete category - PM Admin + Master Admin only
taskTemplateCategoriesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteTaskTemplateCategory(id));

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
                "Task template category deleted successfully!"
            ) satisfies DeleteTaskTemplateCategoryApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { taskTemplateCategoriesRoutes };
