import { Sentry } from "./instrument.js";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { API_ENV } from "@gloo-work-portal/env/api";
import type { HonoVariables } from "@gloo-work-portal/routes/types";
import { v1Routes } from "@gloo-work-portal/routes/v1";
import {
    getQueueService,
    initializeQueue,
} from "@gloo-work-portal/services/queue";
import { getErrorApiResponse } from "@gloo-work-portal/utils/api";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger as loggerMiddleware } from "hono/logger";
import { poweredBy } from "hono/powered-by";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { timing } from "hono/timing";
import { trimTrailingSlash } from "hono/trailing-slash";

const CORS_ORIGINS =
    process.env.NODE_ENV === "production"
        ? ["https://gloo.work", "https://dev.gloo.work"]
        : [
              "http://localhost:3000",
              "https://gloo.work",
              "https://dev.gloo.work",
          ];

const app = new Hono<{ Variables: HonoVariables }>();
app.use(poweredBy({ serverName: "gloo-work-portal" }));
app.use(trimTrailingSlash());
app.use(timing());
app.use(secureHeaders());
app.use(loggerMiddleware());
app.use("*", requestId());
app.use(
    cors({
        origin: CORS_ORIGINS,
        credentials: true,
    })
);

app.onError((err, c) => {
    Sentry.captureException(err);
    console.error("Internal server error: ", err);
    return c.json(
        getErrorApiResponse("Internal server error!"),
        API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
    );
});

app.get("/", (c) => {
    return c.redirect("/v1");
});

app.route("/v1", v1Routes);

// Graceful shutdown handling
process.on("SIGINT", async () => {
    console.log("\nShutting down gracefully...");

    try {
        const queue = getQueueService();
        await queue.shutdown();
        console.log("Queue service stopped");
    } catch (error) {
        console.error("Error stopping queue service:", error);
    }

    await Sentry.flush(2000);
    console.log("Goodbye!");
    process.exit(0);
});

process.on("SIGTERM", async () => {
    console.log("\nReceived SIGTERM, shutting down gracefully...");
    await Sentry.flush(2000);
    process.exit(0);
});

// Start the servers
async function startServers() {
    try {
        console.log("🚀 Starting Glow Work Portal API Server...");

        // Initialize queue service for job queuing (worker runs separately)
        console.log("📋 Initializing queue service...");
        await initializeQueue();
        console.log("✅ Queue service initialized (producer mode)");

        // Start HTTP server
        serve(
            {
                fetch: app.fetch,
                port: API_ENV.API_PORT,
            },
            (info) => {
                console.log(
                    `🌐 HTTP Server running on http://localhost:${info.port}`
                );

                console.log("\n✅ All services started successfully!");
            }
        );
    } catch (error) {
        console.error("❌ Failed to start servers:", error);
        process.exit(1);
    }
}

// Handle uncaught exceptions
process.on("uncaughtException", async (error) => {
    console.error("Uncaught Exception:", error);
    Sentry.captureException(error);
    await Sentry.flush(2000);
    process.exit(1);
});

process.on("unhandledRejection", async (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
    Sentry.captureException(reason);
    await Sentry.flush(2000);
    process.exit(1);
});

startServers();
