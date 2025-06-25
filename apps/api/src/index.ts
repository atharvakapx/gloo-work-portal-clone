import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

const app = new Hono();

// Middleware
app.use("*", logger());
app.use("*", cors());

// Routes
app.get("/", (c) => {
    return c.json({
        message: "Gloo Work Portal API",
        version: "0.1.0",
        timestamp: new Date().toISOString(),
    });
});

app.get("/health", (c) => {
    return c.json({
        status: "OK",
        timestamp: new Date().toISOString(),
    });
});

// API v1 routes
const api = new Hono();

api.get("/users", (c) => {
    return c.json({
        users: [],
        total: 0,
    });
});

api.get("/users/:id", (c) => {
    const id = c.req.param("id");
    return c.json(
        {
            id,
            message: "User not found",
        },
        404
    );
});

app.route("/api/v1", api);

// 404 handler
app.notFound((c) => {
    return c.json(
        {
            error: "Not Found",
            path: c.req.path,
        },
        404
    );
});

// Error handler
app.onError((err, c) => {
    console.error(`${err}`);
    return c.json(
        {
            error: "Internal Server Error",
        },
        500
    );
});

const PORT = Number(process.env.PORT) || 8000;

console.log(`🚀 Server is running on port ${PORT}`);

serve({
    fetch: app.fetch,
    port: PORT,
});
