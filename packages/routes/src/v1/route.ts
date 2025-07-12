import { auth } from "@gloo-work-portal/auth";
import type { HonoVariables } from "@gloo-work-portal/types/api";
import { getSuccessApiResponse } from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { authRoutes } from "./auth/route";

const v1Routes = new Hono<{ Variables: HonoVariables }>();

v1Routes.use("*", async (c, next) => {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
        c.set("user", null);
        c.set("session", null);
        return next();
    }

    c.set("user", session.user);
    c.set("session", session.session);
    return next();
});

v1Routes.get("/", (c) => {
    return c.json(
        getSuccessApiResponse(
            { message: "All systems are operational!" },
            "API is running successfully!"
        )
    );
});

// General health check endpoint
v1Routes.get("/health", (c) => {
    return c.json(
        getSuccessApiResponse(
            {
                api: "healthy",
                timestamp: new Date().toISOString(),
            },
            "Health Check Successful"
        )
    );
});

v1Routes.route("/auth", authRoutes);

export { v1Routes };
