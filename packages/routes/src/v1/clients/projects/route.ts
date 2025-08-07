import { type GetAllProjectsApiResponse } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllProjectsOfClient } from "../../../functions/project";
import type { HonoVariables } from "../../../types";
import { checkAuthOrRejectUnauthorized } from "../../../utils/auth";

const clientsProjectsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/clients/:clientId/projects"
);

clientsProjectsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const params = getRequestParams(c.req);

        const projects = await getAllProjectsOfClient(params, {
            clientId: c.req.param("clientId"),
        });

        return c.json(
            getSuccessApiResponse(
                projects,
                "Client projects fetched successfully!"
            ) satisfies GetAllProjectsApiResponse
        );
    }
);

export { clientsProjectsRoutes };
