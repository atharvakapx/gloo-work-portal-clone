import { auth } from "@gloo-work-portal/auth";
import { Hono } from "hono";
import type { HonoVariables } from "../../types";

const authRoutes = new Hono<{ Variables: HonoVariables }>();

authRoutes.on(["POST", "GET"], "/auth/*", (c) => auth.handler(c.req.raw));

export { authRoutes };
