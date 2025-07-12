import type { HonoVariables } from "@gloo-work-portal/types/api";
import { getErrorApiResponse } from "@gloo-work-portal/utils/api";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";

export const checkAuthOrRejectUnauthorized = createMiddleware(
    async (c: Context<{ Variables: HonoVariables }>, next) => {
        console.log("Checking auth or rejecting unauthorized");
        console.log(c.var.session);
        console.log(c.var.user);
        if (!c.var.session || !c.var.user) {
            return c.json(getErrorApiResponse("Unauthorized! Please login."));
        }

        return next();
    }
);
