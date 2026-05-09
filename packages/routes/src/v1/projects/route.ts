import type {
    CreateProjectApiResponse,
    DeleteProjectApiResponse,
    DuplicateProjectApiResponse,
    GetAllProjectsApiResponse,
    GetProjectByIdApiResponse,
    GetProjectTimeStatsApiResponse,
    GetSearchProjectsApiResponse,
    UpdateProjectApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { ProjectTypeValue } from "@gloo-work-portal/types/db";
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
    duplicateProject,
    getAllProjects,
    getProjectById,
    getProjectTimeStats,
    searchProjectsByName,
    updateProject,
} from "../../functions/project";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccess,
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
    const type = c.req.query("type") as ProjectTypeValue | undefined;
    const clientId = c.req.query("clientId");

    const projects = await searchProjectsByName(q, type, clientId);

    return c.json(
        getSuccessApiResponse(
            projects,
            "Projects fetched successfully!"
        ) satisfies GetSearchProjectsApiResponse
    );
});

/**
 * Get project by ID - Access control:
 * - Admin: Full access including invoices
 * - Manager: Full access including invoices
 * - Team/External: Can view project but NO invoices
 */
projectsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        // Check project access level
        const { hasAccess, accessType } = await checkProjectAccess(user.id, id);

        // Superadmin and app-level admins bypass project-membership checks
        // (matches checkProjectAccessOrRejectUnauthorized middleware behavior).
        const isAdmin = user.type === USER_TYPES.ADMIN;
        const isAppAdmin = userAppAccess === APP_ACCESS_TYPES.ADMIN;

        if (!isAdmin && !isAppAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const project = await getProjectById(id);

        if (!project) {
            return c.json(
                getErrorApiResponse("Project not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Admins, app-admins, and project Managers can see invoices
        const canSeeInvoices =
            isAdmin ||
            isAppAdmin ||
            accessType === PROJECT_ACCESS_TYPES.MANAGER;

        // Filter out invoices for non-managers
        const filteredProject = canSeeInvoices
            ? project
            : { ...project, invoices: [] };

        return c.json(
            getSuccessApiResponse(
                filteredProject,
                "Project fetched successfully!"
            ) satisfies GetProjectByIdApiResponse
        );
    }
);

/**
 * Get project time statistics - Access control:
 * - Admin: Full access
 * - Manager: Full access
 * - Team/External: Cannot access (need manager access to see budget info)
 */
projectsRoutes.get(
    "/:id/time-stats",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        // Check project access level
        const { hasAccess, accessType } = await checkProjectAccess(user.id, id);

        // Admin users bypass project-level checks
        const isAdmin = user.type === USER_TYPES.ADMIN;

        // Only Manager and Admin can see time stats (budget information)
        const canSeeTimeStats =
            isAdmin || accessType === PROJECT_ACCESS_TYPES.MANAGER;

        if (!canSeeTimeStats || (!isAdmin && !hasAccess)) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to project time statistics."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const [timeStats, error] = await tryCatch(getProjectTimeStats(id));

        if (error) {
            const errorMessage = getErrorMessage(error);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                timeStats,
                "Project time statistics fetched successfully!"
            ) satisfies GetProjectTimeStatsApiResponse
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

projectsRoutes.post(
    "/:id/duplicate",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const body = await c.req.json().catch(() => ({}));
        const includeTasks = body.includeTasks === true;

        const [project, duplicateError] = await tryCatch(
            duplicateProject({
                projectId: id,
                submittedBy: user.id,
                includeTasks,
            })
        );

        if (duplicateError) {
            const errorMessage = getErrorMessage(duplicateError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                project,
                "Project duplicated successfully!"
            ) satisfies DuplicateProjectApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { projectsRoutes };
