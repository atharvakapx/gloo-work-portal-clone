import type {
    CreateTaskSubmissionApiResponse,
    GetTaskSubmissionsApiResponse,
    MarkTaskSubmissionAsAnsweredApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    NOTIFICATION_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { API_ENV } from "@gloo-work-portal/env/api";
import { notificationService } from "@gloo-work-portal/services/notifications";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createTaskSubmissionSchema } from "@gloo-work-portal/validators/task-submission";
import { Hono } from "hono";
import { getTaskById, isUserTaskAssignee } from "../../../functions/task";
import {
    createTaskSubmission,
    getAllSubmissionsOfTask,
    getTaskSubmissionById,
    markTaskSubmissionAsAnswered,
} from "../../../functions/task-submission";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccess,
} from "../../../utils/auth";

const taskSubmissionsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/tasks/:taskId/submissions");

/**
 * Create task submission - Access control:
 * - Manager/Team: Can submit on any task in the project
 * - External: Can only submit on tasks assigned to them
 */
taskSubmissionsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const taskId = c.req.param("taskId");
        const user = c.get("user");

        // Get task to check project access
        const task = await getTaskById(taskId);

        if (!task) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check project access
        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            task.projectId
        );

        // Admin users bypass project-level checks
        const isAdmin = user.type === USER_TYPES.ADMIN;

        if (!isAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // External users can only submit on tasks assigned to them
        if (!isAdmin && accessType === PROJECT_ACCESS_TYPES.EXTERNAL) {
            const isAssignee = await isUserTaskAssignee(taskId, user.id);
            if (!isAssignee) {
                return c.json(
                    getErrorApiResponse(
                        "Unauthorized! You can only submit on tasks assigned to you."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        const { data, error } = await validateReqBody(
            c.req,
            createTaskSubmissionSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [submission, submissionError] = await tryCatch(
            createTaskSubmission({
                ...data,
                taskId,
                submittedBy: user.id,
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
                "Task submission created successfully!"
            ) satisfies CreateTaskSubmissionApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

/**
 * Get task submissions - Access control:
 * - Manager/Team: Can view all submissions for tasks in the project
 * - External: Can only view submissions for tasks assigned to them
 */
taskSubmissionsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const taskId = c.req.param("taskId");
        const user = c.get("user");

        // Get task to check project access
        const task = await getTaskById(taskId);

        if (!task) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check project access
        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            task.projectId
        );

        // Admin users bypass project-level checks
        const isAdmin = user.type === USER_TYPES.ADMIN;

        if (!isAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // External users can only view submissions for tasks assigned to them
        if (!isAdmin && accessType === PROJECT_ACCESS_TYPES.EXTERNAL) {
            const isAssignee = await isUserTaskAssignee(taskId, user.id);
            if (!isAssignee) {
                return c.json(
                    getErrorApiResponse(
                        "Unauthorized! You can only view submissions for tasks assigned to you."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        const submissions = await getAllSubmissionsOfTask({ taskId });

        if (!submissions) {
            return c.json(
                getErrorApiResponse("Task submissions not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                submissions,
                "Task submissions fetched successfully!"
            ) satisfies GetTaskSubmissionsApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

/**
 * Toggle isAnswered on task submission - Access control:
 * - Submission creator (submittedBy) can toggle
 * - Respondee (responseBy) can toggle
 * - Admin users can toggle
 */
taskSubmissionsRoutes.patch(
    "/:submissionId/answer",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const taskId = c.req.param("taskId");
        const submissionId = c.req.param("submissionId");
        const user = c.get("user");

        // Get submission to verify ownership/permissions
        const submission = await getTaskSubmissionById(submissionId);

        if (!submission) {
            return c.json(
                getErrorApiResponse("Submission not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Verify submission belongs to the task
        if (submission.taskId !== taskId) {
            return c.json(
                getErrorApiResponse("Submission does not belong to this task!"),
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

        // Toggle the isAnswered status (flip current value)
        const newIsAnswered = !submission.isAnswered;

        const [result, error] = await tryCatch(
            markTaskSubmissionAsAnswered({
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

        // Send notification to submittedBy when marked as answered (not when unmarked)
        if (newIsAnswered && submission.submittedBy !== user.id) {
            // Get task details for the link
            const task = await getTaskById(taskId);

            if (task) {
                await notificationService.sendToUser(submission.submittedBy, {
                    type: NOTIFICATION_TYPES.SUBMISSIONS.SUBMISSION_ANSWERED,
                    title: "Response Request Answered",
                    description:
                        "Your response request has been marked as answered",
                    link: `${API_ENV.WEBAPP_URL}/dashboard/projects/${task.projectId}/tasks/${taskId}`,
                    triggeredByUserId: user.id,
                });
            }
        }

        return c.json(
            getSuccessApiResponse(
                result,
                newIsAnswered
                    ? "Submission marked as answered!"
                    : "Submission marked as pending!"
            ) satisfies MarkTaskSubmissionAsAnsweredApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { taskSubmissionsRoutes };
