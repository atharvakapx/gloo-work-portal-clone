import type { CreateProjectApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createProjectSchema } from "@gloo-work-portal/validators/project";
import { Hono } from "hono";
import { createProject } from "../../functions/project";
import type { HonoVariables } from "../../types";
import { checkAuthOrRejectUnauthorized } from "../../utils/auth";

const projectsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/projects"
);

projectsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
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

export { projectsRoutes };
