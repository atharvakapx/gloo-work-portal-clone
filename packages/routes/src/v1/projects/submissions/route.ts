import type {
    CreateProjectSubmissionApiResponse,
    GetAllProjectSubmissionsApiResponse,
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
import { createProjectSubmissionSchema } from "@gloo-work-portal/validators/project-submission";
import { Hono } from "hono";
import {
    createProjectSubmission,
    getAllSubmissionsOfUser,
} from "../../../functions/project-submission";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const projectsSubmissionsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/projects/:projectId/submissions");

projectsSubmissionsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),

    async (c) => {
        const projectId = c.req.param("projectId");

        const { data, error } = await validateReqBody(
            c.req,
            createProjectSubmissionSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [submission, submissionError] = await tryCatch(
            createProjectSubmission({
                ...data,
                projectId,
                submittedBy: c.get("user").id,
            })
        );

        if (submissionError) {
            const errorMessage = getErrorMessage(submissionError);

            if (errorMessage.includes("Upload not found!")) {
                return c.json(
                    getErrorApiResponse("File not uploaded!"),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                submission,
                "Project submission created successfully!"
            ) satisfies CreateProjectSubmissionApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

projectsSubmissionsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const projectId = c.req.param("projectId");

        const params = getRequestParams(c.req);

        const submissions = await getAllSubmissionsOfUser(params, {
            projectId,
        });

        return c.json(
            getSuccessApiResponse(
                submissions,
                "Project submissions fetched successfully!"
            ) satisfies GetAllProjectSubmissionsApiResponse
        );
    }
);

export { projectsSubmissionsRoutes };
