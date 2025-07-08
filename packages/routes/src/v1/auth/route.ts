import { auth } from "@gloo-work-portal/auth";
import type { HonoVariables } from "@gloo-work-portal/types/api";
import { Hono } from "hono";

const authRoutes = new Hono<{ Variables: HonoVariables }>();

authRoutes.on(["POST", "GET"], "**", (c) => auth.handler(c.req.raw));

export { authRoutes };
