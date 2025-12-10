#!/usr/bin/env node
import { Sentry } from "../instrument.js";
import {
    // processDiscordNotification, // DISABLED: Discord notifications not supported
    processEmailNotification,
} from "@gloo-work-portal/services/notifications";
import {
    getQueueService,
    initializeQueue,
} from "@gloo-work-portal/services/queue";

console.log("🚀 Starting queue worker...");

async function startWorker() {
    try {
        // Initialize queue service
        const queue = await initializeQueue();

        console.log("📋 Queue service initialized");

        // Register job processors
        await queue.registerWorker("send-email", processEmailNotification, {
            concurrency: 2,
        });
        // DISABLED: Discord notifications are not supported for now
        // await queue.registerWorker("send-discord", processDiscordNotification, {
        //     concurrency: 1,
        // });

        console.log("✅ Job processors registered:");
        console.log("  📧 send-email (concurrency: 2)");
        // console.log("  💬 send-discord (concurrency: 1)"); // DISABLED

        // Health monitoring
        setInterval(
            async () => {
                try {
                    const stats = await queue.getQueueStats([
                        "send-email",
                        // "send-discord", // DISABLED: Discord notifications not supported
                    ]);

                    let totalWaiting = 0;
                    for (const [queueName, stat] of Object.entries(stats)) {
                        const waiting = stat.waiting;
                        if (waiting > 0) {
                            console.log(
                                `📊 Queue ${queueName}: ${waiting} jobs waiting`
                            );
                            totalWaiting += waiting;
                        }
                    }

                    if (totalWaiting === 0) {
                        console.log(`😴 All queues empty`);
                    }
                } catch (error) {
                    console.error("Error checking queue status:", error);
                }
            },
            2 * 60 * 1000
        ); // Check every 2 minutes

        console.log("🎯 Worker ready");
        console.log("📊 Monitoring queues every 2 minutes");
    } catch (error) {
        console.error("Failed to start worker:", error);
        Sentry.captureException(error);
        await Sentry.flush(2000);
        process.exit(1);
    }
}

// Graceful shutdown
async function shutdown() {
    console.log("\nShutting down queue worker...");

    try {
        const queue = getQueueService();
        await queue.shutdown();
        await Sentry.flush(2000);
        console.log("Queue worker stopped gracefully");
        process.exit(0);
    } catch (error) {
        console.error("Error during shutdown:", error);
        Sentry.captureException(error);
        await Sentry.flush(2000);
        process.exit(1);
    }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// PM2 graceful shutdown
process.on("message", (msg) => {
    if (msg === "shutdown") {
        shutdown();
    }
});

// Start the worker
startWorker();

// Keep process alive
process.title = "queue-worker";
