#!/usr/bin/env node
import { sendBirthdayReminders } from "@gloo-work-portal/routes/functions/leave";
import cron, { type ScheduledTask } from "node-cron";
import { Sentry } from "../instrument.js";

console.log("Starting cron worker...");

const tasks: ScheduledTask[] = [];

async function runBirthdayReminders() {
    try {
        console.log(
            `[${new Date().toISOString()}] Running birthday reminder check...`
        );

        const result = await sendBirthdayReminders();

        console.log(
            `[${new Date().toISOString()}] Birthday reminder complete: ${result.birthdaysFound} birthdays found, ${result.notificationsSent} notifications sent`
        );
    } catch (error) {
        console.error("Error running birthday reminders:", error);
        Sentry.captureException(error);
    }
}

function registerCronJobs() {
    // Birthday reminders - runs daily at 9:00 AM SGT
    const birthdayTask = cron.schedule("0 9 * * *", runBirthdayReminders, {
        timezone: "Asia/Singapore",
    });
    tasks.push(birthdayTask);
    console.log("Registered: Birthday reminders (daily at 9:00 AM SGT)");

    // Add more cron jobs here as needed:
    // const anotherTask = cron.schedule("...", handler, { timezone: "Asia/Singapore" });
    // tasks.push(anotherTask);
}

function startCronWorker() {
    registerCronJobs();

    // Run birthday reminders on startup
    runBirthdayReminders();

    console.log(`Cron worker started with ${tasks.length} scheduled job(s)`);
}

async function shutdown() {
    console.log("\nShutting down cron worker...");

    for (const task of tasks) {
        task.stop();
    }

    await Sentry.flush(2000);
    console.log("Cron worker stopped");
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

process.on("message", (msg) => {
    if (msg === "shutdown") {
        shutdown();
    }
});

startCronWorker();

process.title = "cron-worker";
