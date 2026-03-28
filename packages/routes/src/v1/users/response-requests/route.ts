import type { GetPendingResponseRequestsApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { Hono } from "hono";
import {
    getPendingProjectResponseRequests,
    markProjectSubmissionAsRead,
} from "../../../functions/project-submission";
import {
    getPendingResponseRequests,
    markTaskSubmissionAsRead,
} from "../../../functions/task-submission";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const userResponseRequestsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/users/:userId/response-requests");

userResponseRequestsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: [APPS.TIME_MANAGER, APPS.DASHBOARD],
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const userId = c.req.param("userId");

        const [taskRequests, projectRequests] = await Promise.all([
            getPendingResponseRequests({ userId }),
            getPendingProjectResponseRequests({ userId }),
        ]);

        const taggedTaskRequests = taskRequests.map((r) => ({
            ...r,
            source: "task" as const,
        }));

        const taggedProjectRequests = projectRequests.map((r) => ({
            ...r,
            source: "project" as const,
        }));

        const allRequests = [
            ...taggedTaskRequests,
            ...taggedProjectRequests,
        ].sort((a, b) => {
            const dateA = a.responseDeadline
                ? new Date(a.responseDeadline).getTime()
                : Infinity;
            const dateB = b.responseDeadline
                ? new Date(b.responseDeadline).getTime()
                : Infinity;
            return dateA - dateB;
        });

        return c.json(
            getSuccessApiResponse(
                allRequests,
                "Pending response requests fetched successfully!"
            ) satisfies GetPendingResponseRequestsApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

userResponseRequestsRoutes.patch(
    "/:submissionId/read",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: [APPS.TIME_MANAGER, APPS.DASHBOARD],
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const submissionId = c.req.param("submissionId");

        // Determine source from ID prefix: "tsb_" = task, "psn_" = project
        const markAsRead = submissionId.startsWith("psn_")
            ? markProjectSubmissionAsRead
            : markTaskSubmissionAsRead;

        const [result, error] = await tryCatch(markAsRead({ submissionId }));

        if (error) {
            return c.json(
                getErrorApiResponse(getErrorMessage(error)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(result, "Submission marked as read!"),
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { userResponseRequestsRoutes };
