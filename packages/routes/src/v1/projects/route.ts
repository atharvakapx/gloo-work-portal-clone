import type {
    CreateProjectApiResponse,
    DeleteProjectApiResponse,
    GetAllProjectsApiResponse,
    GetProjectByIdApiResponse,
    GetSearchProjectsApiResponse,
    UpdateProjectApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createProjectSchema,
    updateProjectSchema,
} from "@gloo-work-portal/validators/project";
import { Hono } from "hono";
import {
    createProject,
    deleteProject,
    getAllProjects,
    getProjectById,
    searchProjectsByName,
    updateProject,
} from "../../functions/project";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const projectsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/projects"
);

projectsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createProjectSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [project, createProjectError] = await tryCatch(
            createProject({ ...data, submittedBy: user.id })
        );

        if (createProjectError) {
            const errorMessage = getErrorMessage(createProjectError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                project,
                "Project created successfully!"
            ) satisfies CreateProjectApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

projectsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const projects = await getAllProjects(params);

        return c.json(
            getSuccessApiResponse(
                projects,
                "All projects fetched successfully!"
            ) satisfies GetAllProjectsApiResponse
        );
    }
);

projectsRoutes.get("/search", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";

    const projects = await searchProjectsByName(q);

    return c.json(
        getSuccessApiResponse(
            projects,
            "Projects fetched successfully!"
        ) satisfies GetSearchProjectsApiResponse
    );
});

projectsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();

        const project = await getProjectById(id);

        if (!project) {
            return c.json(
                getErrorApiResponse("Project not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                project,
                "Project fetched successfully!"
            ) satisfies GetProjectByIdApiResponse
        );
    }
);

projectsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateProjectSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateProjectError] = await tryCatch(
            updateProject({ ...data, id })
        );

        if (updateProjectError) {
            const errorMessage = getErrorMessage(updateProjectError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Project updated successfully!"
            ) satisfies UpdateProjectApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

projectsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteProject(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Project deleted successfully!"
            ) satisfies DeleteProjectApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { projectsRoutes };
