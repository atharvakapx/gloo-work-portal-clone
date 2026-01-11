import type {
    CreateTaskSubmissionApiResponse,
    GetTaskSubmissionsApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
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

export { taskSubmissionsRoutes };
