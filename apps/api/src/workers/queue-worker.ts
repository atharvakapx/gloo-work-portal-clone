#!/usr/bin/env node
import { Sentry } from "../instrument.js";
import { QUEUE_NAMES } from "@gloo-work-portal/constants/db";
import {
    // processDiscordNotification, // DISABLED: Discord notifications not supported
    processEmailNotification,
} from "@gloo-work-portal/notifications";
import {
    getQueueService,
    initializeQueue,
    type Job,
    type JobProcessor,
} from "@gloo-work-portal/queue";
import {
    processGoogleCalendarPullJob,
    processGoogleCalendarPushJob,
} from "@gloo-work-portal/routes/functions/google-calendar";

console.log("🚀 Starting queue worker...");

/**
 * Wrap a job processor so any thrown error is captured to Sentry before being
 * re-thrown for pg-boss's retry machinery. Without this, processor failures
 * only land in stdout and an internal DB column nobody monitors.
 */
function withSentry<T>(
    queueName: string,
    processor: JobProcessor<T>
): JobProcessor<T> {
    return async (job: Job<T>) => {
        try {
            return await processor(job);
        } catch (err) {
            Sentry.captureException(err, {
                tags: { queue: queueName, jobId: job.id },
            });
            throw err;
        }
    };
}

async function startWorker() {
    try {
        // Initialize queue service
        const queue = await initializeQueue();

        console.log("📋 Queue service initialized");

        // Register job processors
        await queue.registerWorker(
            "send-email",
            withSentry("send-email", processEmailNotification),
            { concurrency: 2 }
        );
        await queue.registerWorker(
            QUEUE_NAMES.GOOGLE_CALENDAR_PUSH,
            withSentry(
                QUEUE_NAMES.GOOGLE_CALENDAR_PUSH,
                processGoogleCalendarPushJob
            ),
            { concurrency: 4 }
        );
        await queue.registerWorker(
            QUEUE_NAMES.GOOGLE_CALENDAR_PULL,
            withSentry(
                QUEUE_NAMES.GOOGLE_CALENDAR_PULL,
                processGoogleCalendarPullJob
            ),
            { concurrency: 4 }
        );
        // DISABLED: Discord notifications are not supported for now
        // await queue.registerWorker("send-discord", processDiscordNotification, {
        //     concurrency: 1,
        // });

        console.log("✅ Job processors registered:");
        console.log("  📧 send-email (concurrency: 2)");
        console.log(
            `  📅 ${QUEUE_NAMES.GOOGLE_CALENDAR_PUSH} (concurrency: 4)`
        );
        console.log(
            `  📅 ${QUEUE_NAMES.GOOGLE_CALENDAR_PULL} (concurrency: 4)`
        );
        // console.log("  💬 send-discord (concurrency: 1)"); // DISABLED

        // Health monitoring
        setInterval(
            async () => {
                try {
                    const stats = await queue.getQueueStats([
                        "send-email",
                        QUEUE_NAMES.GOOGLE_CALENDAR_PUSH,
                        QUEUE_NAMES.GOOGLE_CALENDAR_PULL,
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
