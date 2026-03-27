import type {
    GetAllTeamDirectoryUsersApiResponse,
    GetTeamDirectoryUserByIdApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import {
    getAllTeamDirectoryUsers,
    getTeamDirectoryUserById,
} from "../../functions/team-directory";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const teamDirectoryRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/team-directory");

teamDirectoryRoutes.get(
    "/users",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TEAM_DIRECTORY,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        // Default to 500 to fetch all users at once for team directory
        if (!c.req.query("limit")) {
            params.limit = 500;
            params.offset = (params.page - 1) * params.limit;
        }

        const users = await getAllTeamDirectoryUsers(params);

        return c.json(
            getSuccessApiResponse(
                users,
                "Team directory users fetched successfully!"
            ) satisfies GetAllTeamDirectoryUsersApiResponse
        );
    }
);

teamDirectoryRoutes.get(
    "/users/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TEAM_DIRECTORY,
    }),
    async (c) => {
        const { id } = c.req.param();

        const user = await getTeamDirectoryUserById(id);

        if (!user) {
            return c.json(
                getErrorApiResponse("User not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                user,
                "Team directory user fetched successfully!"
            ) satisfies GetTeamDirectoryUserByIdApiResponse
        );
    }
);

export { teamDirectoryRoutes };
