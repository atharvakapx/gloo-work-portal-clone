#!/usr/bin/env node
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import {
    carryForwardPublicHolidays,
    resetLeaveBalancesForNewYear,
    sendBirthdayReminders,
} from "@gloo-work-portal/routes/functions/leave";
import { eq } from "drizzle-orm";
import cron, { type ScheduledTask } from "node-cron";
import { Sentry } from "../instrument.js";

console.log("Starting cron worker...");

const tasks: ScheduledTask[] = [];

function getCurrentYearInSGT(): number {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Singapore",
        year: "numeric",
    }).formatToParts(new Date());
    return Number(parts.find((p) => p.type === "year")!.value);
}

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

async function runNewYearLeaveReset() {
    try {
        const year = getCurrentYearInSGT();
        console.log(
            `[${new Date().toISOString()}] Running leave balance reset for year ${year}...`
        );

        const result = await resetLeaveBalancesForNewYear(year);

        console.log(
            `[${new Date().toISOString()}] Leave balance reset complete: ${result.created} created, ${result.skipped} skipped, ${result.total} total users`
        );
    } catch (error) {
        console.error("Error running leave balance reset:", error);
        Sentry.captureException(error);
    }
}

async function runPublicHolidayCarryForward() {
    try {
        const currentYear = getCurrentYearInSGT();
        const previousYear = currentYear - 1;
        console.log(
            `[${new Date().toISOString()}] Carrying forward public holidays from ${previousYear} to ${currentYear}...`
        );

        // Find an admin user to attribute the carried-forward holidays to
        const [adminUser] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.type, USER_TYPES.ADMIN))
            .orderBy(users.id)
            .limit(1);

        if (!adminUser) {
            const msg = "No admin user found for public holiday carry-forward";
            console.error(msg);
            Sentry.captureMessage(msg, "error");
            return;
        }

        const result = await carryForwardPublicHolidays(
            previousYear,
            currentYear,
            adminUser.id
        );

        console.log(
            `[${new Date().toISOString()}] Public holiday carry-forward complete: ${result.created} created, ${result.skipped} skipped, ${result.total} total holidays`
        );
    } catch (error) {
        console.error("Error running public holiday carry-forward:", error);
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

    // Leave balance reset - runs at midnight Jan 1st SGT
    const leaveResetTask = cron.schedule("0 0 1 1 *", runNewYearLeaveReset, {
        timezone: "Asia/Singapore",
    });
    tasks.push(leaveResetTask);
    console.log(
        "Registered: Leave balance reset (annually at midnight Jan 1st SGT)"
    );

    // Public holiday carry-forward - runs at 00:05 Jan 1st SGT (staggered from leave reset)
    const holidayCarryForwardTask = cron.schedule(
        "5 0 1 1 *",
        runPublicHolidayCarryForward,
        { timezone: "Asia/Singapore" }
    );
    tasks.push(holidayCarryForwardTask);
    console.log(
        "Registered: Public holiday carry-forward (annually at 00:05 Jan 1st SGT)"
    );
}

function startCronWorker() {
    registerCronJobs();

    // Run idempotent jobs on startup for catch-up
    runBirthdayReminders();
    runNewYearLeaveReset();
    runPublicHolidayCarryForward();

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
