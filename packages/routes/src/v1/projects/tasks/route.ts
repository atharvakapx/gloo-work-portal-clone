import type {
    CreateTaskApiResponse,
    GetProjectTasksApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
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

        const projectId = c.req.param("projectId");

        const { data, error } = await validateReqBody(c.req, createTaskSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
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
