import type {
    GetSearchClientsApiResponse,
    GetSearchProjectsApiResponse,
    GetSearchUsersApiResponse,
} from "@gloo-work-portal/api-types";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { searchClientsByName } from "../../functions/client";
import { searchProjectsByName } from "../../functions/project";
import { searchUsersByName } from "../../functions/search";
import type { HonoVariables } from "../../types";
import { checkAuthOrRejectUnauthorized } from "../../utils/auth";

const searchRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/search"
);

searchRoutes.get("/users", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";
    const user = c.get("user");

    const users = await searchUsersByName(q, user.id);

    return c.json(
        getSuccessApiResponse(
            users,
            "Users fetched successfully"
        ) satisfies GetSearchUsersApiResponse
    );
});

searchRoutes.get("/projects", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";

    const projects = await searchProjectsByName(q);

    return c.json(
        getSuccessApiResponse(
            projects,
            "Projects fetched successfully!"
        ) satisfies GetSearchProjectsApiResponse
    );
});

searchRoutes.get("/clients", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";

    const clients = await searchClientsByName(q);

    return c.json(
        getSuccessApiResponse(
            clients,
            "Clients fetched successfully!"
        ) satisfies GetSearchClientsApiResponse
    );
});

export { searchRoutes };
