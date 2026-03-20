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
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const userId = c.req.param("userId");

        const requests = await getPendingResponseRequests({ userId });

        return c.json(
            getSuccessApiResponse(
                requests,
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
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const submissionId = c.req.param("submissionId");

        const [result, error] = await tryCatch(
            markTaskSubmissionAsRead({ submissionId })
        );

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
