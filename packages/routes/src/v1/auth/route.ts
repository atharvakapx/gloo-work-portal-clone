import { auth } from "@gloo-work-portal/auth";
import { Hono } from "hono";
import type { HonoVariables } from "../../types";

const authRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/auth");

authRoutes.on(["POST", "GET"], "**", (c) => auth.handler(c.req.raw));

export { authRoutes };
