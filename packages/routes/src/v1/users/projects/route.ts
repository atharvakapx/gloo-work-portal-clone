import {
    type GetAllProjectsApiResponse,
    type GetProjectTasksApiResponse,
} from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllProjectsOfUser } from "../../../functions/project";
import { getUserProjectTasks } from "../../../functions/task";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersProjectsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/users/:userId/projects"
);

usersProjectsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const projects = await getAllProjectsOfUser(params, {
            userId: c.req.param("userId"),
        });

        return c.json(
            getSuccessApiResponse(
                projects,
                "User projects fetched successfully!"
            ) satisfies GetAllProjectsApiResponse
        );
    }
);

usersProjectsRoutes.get(
    "/:projectId/tasks",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: [APPS.PROJECT_MANAGER, APPS.TIME_MANAGER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const tasks = await getUserProjectTasks(params, {
            userId: c.req.param("userId"),
            projectId: c.req.param("projectId"),
        });

        return c.json(
            getSuccessApiResponse(
                tasks,
                "User project tasks fetched successfully!"
            ) satisfies GetProjectTasksApiResponse
        );
    }
);

export { usersProjectsRoutes };
