import type { UpdateProjectAccessApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APP_ACCESS_TYPES,
    APPS,
    PROJECT_ACCESS_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createProjectAccessSchema } from "@gloo-work-portal/validators/project-access";
import { Hono } from "hono";
import { updateProjectAccess } from "../../../functions/project";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccessOrRejectUnauthorized,
} from "../../../utils/auth";

const projectsAccessRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/projects/:projectId/access"
);

/**
 * Update project access - Only Admin or Project Manager can manage access
 */
projectsAccessRoutes.patch(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    checkProjectAccessOrRejectUnauthorized({
        allowedRoles: [PROJECT_ACCESS_TYPES.MANAGER],
    }),
    async (c) => {
        const projectId = c.req.param("projectId");

        const { data, error } = await validateReqBody(
            c.req,
            createProjectAccessSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [access, updateAccessError] = await tryCatch(
            updateProjectAccess({ ...data, projectId })
        );

        if (updateAccessError) {
            const errorMessage = getErrorMessage(updateAccessError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id: access },
                "Project access updated successfully!"
            ) satisfies UpdateProjectAccessApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { projectsAccessRoutes };
