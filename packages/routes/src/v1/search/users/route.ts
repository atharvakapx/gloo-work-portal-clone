import type { GetSearchUsersApiResponse } from "@gloo-work-portal/api-types";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { searchUsersByName } from "../../../functions/search";
import type { HonoVariables } from "../../../types";
import { checkAuthOrRejectUnauthorized } from "../../../utils/auth";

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

export { searchRoutes };
