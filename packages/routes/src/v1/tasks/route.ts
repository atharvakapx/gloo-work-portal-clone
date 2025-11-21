import type { UpdateTaskApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { updateTaskSchema } from "@gloo-work-portal/validators/task";
import { Hono } from "hono";
import { updateTask } from "../../functions/task";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const tasksRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/tasks");

tasksRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const id = c.req.param("id");

        const { data, error } = await validateReqBody(c.req, updateTaskSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [task, updateTaskError] = await tryCatch(
            updateTask({ ...data, id })
        );

        if (updateTaskError) {
            const errorMessage = getErrorMessage(updateTaskError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                task,
                "Task updated successfully!"
            ) satisfies UpdateTaskApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { tasksRoutes };
