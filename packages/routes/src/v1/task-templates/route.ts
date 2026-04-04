import type {
    CreateTaskTemplateApiResponse,
    DeleteTaskTemplateApiResponse,
    GetAllTaskTemplatesApiResponse,
    GetSearchTaskTemplatesApiResponse,
    GetTaskTemplateByIdApiResponse,
    UpdateTaskTemplateApiResponse,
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
    createTaskTemplateSchema,
    updateTaskTemplateSchema,
} from "@gloo-work-portal/validators/task-template";
import { Hono } from "hono";
import {
    createTaskTemplate,
    deleteTaskTemplate,
    getAllTaskTemplates,
    getTaskTemplateById,
    searchTaskTemplatesByName,
    updateTaskTemplate,
} from "../../functions/task-template";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const taskTemplatesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/task-templates");

// Create template - Any PM user (USER or ADMIN)
taskTemplatesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createTaskTemplateSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [template, createTemplateError] = await tryCatch(
            createTaskTemplate({ ...data, createdBy: user.id })
        );

        if (createTemplateError) {
            const errorMessage = getErrorMessage(createTemplateError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                template,
                "Task template created successfully!"
            ) satisfies CreateTaskTemplateApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

// List templates - Any PM user
taskTemplatesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const categoryId = c.req.query("categoryId");
        const clientId = c.req.query("clientId");

        const templates = await getAllTaskTemplates(params, {
            categoryId: categoryId || undefined,
            clientId: clientId || undefined,
        });

        return c.json(
            getSuccessApiResponse(
                templates,
                "All task templates fetched successfully!"
            ) satisfies GetAllTaskTemplatesApiResponse
        );
    }
);

// Search templates - Any PM user
taskTemplatesRoutes.get(
    "/search",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const q = c.req.query("q") ?? "";

        const templates = await searchTaskTemplatesByName(q);

        return c.json(
            getSuccessApiResponse(
                templates,
                "Templates fetched successfully!"
            ) satisfies GetSearchTaskTemplatesApiResponse
        );
    }
);

// Get template by ID - Any PM user
taskTemplatesRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();

        const template = await getTaskTemplateById(id);

        if (!template) {
            return c.json(
                getErrorApiResponse("Task template not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                template,
                "Task template fetched successfully!"
            ) satisfies GetTaskTemplateByIdApiResponse
        );
    }
);

// Update template - Any PM user
taskTemplatesRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateTaskTemplateSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [template, updateTemplateError] = await tryCatch(
            updateTaskTemplate({ ...data, id })
        );

        if (updateTemplateError) {
            const errorMessage = getErrorMessage(updateTemplateError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                template,
                "Task template updated successfully!"
            ) satisfies UpdateTaskTemplateApiResponse
        );
    }
);

// Delete template - PM Admin + Master Admin only
taskTemplatesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteTaskTemplate(id));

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
                "Task template deleted successfully!"
            ) satisfies DeleteTaskTemplateApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { taskTemplatesRoutes };
