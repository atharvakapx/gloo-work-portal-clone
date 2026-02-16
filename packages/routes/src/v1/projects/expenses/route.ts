import type { GetAllExpensesApiResponse } from "@gloo-work-portal/api-types";
import { APPS, PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllExpensesOfProject } from "../../../functions/expense";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccessOrRejectUnauthorized,
} from "../../../utils/auth";

const projectsExpensesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/projects/:projectId/expenses");

projectsExpensesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    checkProjectAccessOrRejectUnauthorized({
        allowedRoles: [PROJECT_ACCESS_TYPES.MANAGER],
    }),
    async (c) => {
        const projectId = c.req.param("projectId");
        const params = getRequestParams(c.req);

        const expenses = await getAllExpensesOfProject(params, { projectId });

        return c.json(
            getSuccessApiResponse(
                expenses,
                "Project expenses fetched successfully!"
            ) satisfies GetAllExpensesApiResponse
        );
    }
);

export { projectsExpensesRoutes };
