import type {
    CreateTemplateSubtaskApiResponse,
    DeleteTemplateSubtaskApiResponse,
    ReorderTemplateSubtasksApiResponse,
    UpdateTemplateSubtaskApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createTemplateSubtaskSchema,
    reorderTemplateSubtasksSchema,
    updateTemplateSubtaskSchema,
} from "@gloo-work-portal/validators/template-subtask";
import { Hono } from "hono";
import {
    createTemplateSubtask,
    deleteTemplateSubtask,
    reorderTemplateSubtasks,
    updateTemplateSubtask,
} from "../../../functions/template-subtask";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const templateSubtasksRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/task-templates/:templateId/subtasks");

// Create subtask
templateSubtasksRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { templateId } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            createTemplateSubtaskSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [subtask, createError] = await tryCatch(
            createTemplateSubtask({ ...data, templateId })
        );

        if (createError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(createError)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                subtask,
                "Template subtask created successfully!"
            ) satisfies CreateTemplateSubtaskApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

// Reorder subtasks
templateSubtasksRoutes.post(
    "/reorder",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { templateId } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            reorderTemplateSubtasksSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, reorderError] = await tryCatch(
            reorderTemplateSubtasks(templateId, data.orderedIds)
        );

        if (reorderError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(reorderError)),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Template subtasks reordered successfully!"
            ) satisfies ReorderTemplateSubtasksApiResponse
        );
    }
);

// Update subtask
templateSubtasksRoutes.patch(
    "/:subtaskId",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { templateId, subtaskId } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateTemplateSubtaskSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [subtask, updateError] = await tryCatch(
            updateTemplateSubtask({ ...data, id: subtaskId, templateId })
        );

        if (updateError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(updateError)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                subtask,
                "Template subtask updated successfully!"
            ) satisfies UpdateTemplateSubtaskApiResponse
        );
    }
);

// Delete subtask
templateSubtasksRoutes.delete(
    "/:subtaskId",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const { templateId, subtaskId } = c.req.param();

        const [, deleteError] = await tryCatch(
            deleteTemplateSubtask(subtaskId, templateId)
        );

        if (deleteError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(deleteError)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id: subtaskId },
                "Template subtask deleted successfully!"
            ) satisfies DeleteTemplateSubtaskApiResponse
        );
    }
);

export { templateSubtasksRoutes };
