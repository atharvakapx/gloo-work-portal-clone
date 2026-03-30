import type {
    CreateProjectSubmissionApiResponse,
    GetAllProjectSubmissionsApiResponse,
    MarkProjectSubmissionAsAnsweredApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    NOTIFICATION_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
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
    getProjectSubmissionById,
    markProjectSubmissionAsAnswered,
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

        // Notify the responder about the new submission
        if (data.responseBy) {
            try {
                const submitter = c.get("user");
                await notificationService.sendToUser(data.responseBy, {
                    type: NOTIFICATION_TYPES.SUBMISSIONS.RESPONSE_REQUESTED,
                    title: "Response Requested",
                    description: `${submitter.name} requested a response from you on a project`,
                    link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${projectId}`,
                    triggeredByUserId: submitter.id,
                    metadata: {
                        projectId,
                        submissionId: submission.id,
                    },
                });
            } catch {
                // Non-critical: don't fail submission creation if notification fails
            }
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

/**
 * Toggle isAnswered on project submission - Access control:
 * - Submission creator (submittedBy) can toggle
 * - Respondee (responseBy) can toggle
 * - Admin users can toggle
 */
projectsSubmissionsRoutes.patch(
    "/:submissionId/answer",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const projectId = c.req.param("projectId");
        const submissionId = c.req.param("submissionId");
        const user = c.get("user");

        // Get submission to verify ownership/permissions
        const submission = await getProjectSubmissionById(submissionId);

        if (!submission) {
            return c.json(
                getErrorApiResponse("Submission not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Verify submission belongs to the project
        if (submission.projectId !== projectId) {
            return c.json(
                getErrorApiResponse(
                    "Submission does not belong to this project!"
                ),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        // Access control: Only creator, respondee, or admin can toggle
        const isAdmin = user.type === USER_TYPES.ADMIN;
        const isCreator = submission.submittedBy === user.id;
        const isRespondee = submission.responseBy === user.id;

        if (!isAdmin && !isCreator && !isRespondee) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! Only the submission creator, respondee, or admin can mark as answered."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Toggle the isAnswered status
        const newIsAnswered = !submission.isAnswered;

        const [result, error] = await tryCatch(
            markProjectSubmissionAsAnswered({
                submissionId,
                isAnswered: newIsAnswered,
            })
        );

        if (error) {
            return c.json(
                getErrorApiResponse(getErrorMessage(error)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        // Send notification to submittedBy when marked as answered
        if (newIsAnswered && submission.submittedBy !== user.id) {
            await notificationService.sendToUser(submission.submittedBy, {
                type: NOTIFICATION_TYPES.SUBMISSIONS.SUBMISSION_ANSWERED,
                title: "Response Request Answered",
                description:
                    "Your response request has been marked as answered",
                link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${projectId}`,
                triggeredByUserId: user.id,
            });
        }

        return c.json(
            getSuccessApiResponse(
                result,
                newIsAnswered
                    ? "Submission marked as answered!"
                    : "Submission marked as pending!"
            ) satisfies MarkProjectSubmissionAsAnsweredApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { projectsSubmissionsRoutes };
