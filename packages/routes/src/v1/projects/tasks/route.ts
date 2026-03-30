import type {
    CreateTaskApiResponse,
    GetProjectTasksApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createTaskSchema } from "@gloo-work-portal/validators/task";
import { Hono } from "hono";
import { createTask, getTasksByProjectId } from "../../../functions/task";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccessOrRejectUnauthorized,
} from "../../../utils/auth";

const projectsTasksRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/projects/:projectId/tasks"
);

// Create task - Manager and Team can create tasks
// Team users can only assign tasks to themselves
projectsTasksRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    checkProjectAccessOrRejectUnauthorized({
        allowedRoles: [PROJECT_ACCESS_TYPES.MANAGER, PROJECT_ACCESS_TYPES.TEAM],
    }),
    async (c) => {
        const user = c.get("user");
        const userProjectAccess = c.get("userProjectAccess");

        const projectId = c.req.param("projectId");

        const { data, error } = await validateReqBody(c.req, createTaskSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        // Non-admin users cannot set a start date in the past
        if (user.type !== USER_TYPES.ADMIN && data.startDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const [year, month, day] = data.startDate.split("-").map(Number);
            const startDate = new Date(year, month - 1, day);
            if (startDate < today) {
                return c.json(
                    getErrorApiResponse("Start date cannot be in the past."),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }
        }

        // Team users can only assign tasks to themselves
        if (userProjectAccess === PROJECT_ACCESS_TYPES.TEAM) {
            const assignees = data.assignees || [];

            // Assignees must contain only the current user
            if (assignees.length === 0) {
                return c.json(
                    getErrorApiResponse(
                        "You must assign the task to yourself."
                    ),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            const hasOtherAssignees = assignees.some(
                (assigneeId) => assigneeId !== user.id
            );

            if (hasOtherAssignees) {
                return c.json(
                    getErrorApiResponse(
                        "Team members can only assign tasks to themselves."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }

            // Ensure the current user is included as an assignee
            if (!assignees.includes(user.id)) {
                return c.json(
                    getErrorApiResponse(
                        "You must be assigned to the task you create."
                    ),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }
        }

        const [task, createTaskError] = await tryCatch(
            createTask({ ...data, submittedBy: user, projectId })
        );

        if (createTaskError) {
            const errorMessage = getErrorMessage(createTaskError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                task,
                "Task created successfully!"
            ) satisfies CreateTaskApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

// Get tasks - All project members can view, but External only sees their own tasks
projectsTasksRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    checkProjectAccessOrRejectUnauthorized(),
    async (c) => {
        const projectId = c.req.param("projectId");
        const user = c.get("user");
        const userProjectAccess = c.get("userProjectAccess");

        const params = getRequestParams(c.req);

        // External users can only see tasks assigned to them
        const userId =
            userProjectAccess === PROJECT_ACCESS_TYPES.EXTERNAL
                ? user.id
                : undefined;

        const tasks = await getTasksByProjectId(params, {
            projectId,
            userId,
        });

        return c.json(
            getSuccessApiResponse(
                tasks,
                "Project tasks fetched successfully!"
            ) satisfies GetProjectTasksApiResponse
        );
    }
);

export { projectsTasksRoutes };
