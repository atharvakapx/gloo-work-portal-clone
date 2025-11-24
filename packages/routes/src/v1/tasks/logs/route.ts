import type { GetTaskLogsApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { Hono } from "hono";
import { getAllLogsOfTask } from "../../../functions/task-log";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const taskLogsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/tasks/:taskId/logs");

taskLogsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const taskId = c.req.param("taskId");

        const [logs, logsError] = await tryCatch(getAllLogsOfTask({ taskId }));

        if (logsError) {
            const errorMessage = getErrorMessage(logsError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { logs },
                "Task logs fetched successfully!"
            ) satisfies GetTaskLogsApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { taskLogsRoutes };
