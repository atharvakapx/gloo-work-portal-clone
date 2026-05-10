#!/usr/bin/env node
import {
    GOOGLE_CALENDAR_SYNC_STATUSES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { googleCalendarSyncTable, users } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import {
    enqueueGoogleCalendarPull,
    renewGoogleCalendarWatch,
} from "@gloo-work-portal/routes/functions/google-calendar";
import { initializeQueue } from "@gloo-work-portal/queue";
import {
    carryForwardPublicHolidays,
    resetLeaveBalancesForNewYear,
    sendBirthdayReminders,
} from "@gloo-work-portal/routes/functions/leave";
import { and, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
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

async function renewExpiringGoogleChannels() {
    if (!API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED) return;

    try {
        console.log(
            `[${new Date().toISOString()}] Running Google Calendar channel renewal...`
        );

        const cutoff = new Date(Date.now() + 36 * 60 * 60 * 1000); // 36h from now
        const rows = await db
            .select({ userId: googleCalendarSyncTable.userId })
            .from(googleCalendarSyncTable)
            .where(
                and(
                    eq(
                        googleCalendarSyncTable.status,
                        GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE
                    ),
                    isNotNull(googleCalendarSyncTable.channelExpiresAt),
                    lt(googleCalendarSyncTable.channelExpiresAt, cutoff)
                )
            );

        for (const { userId } of rows) {
            // Jitter 0-60s to avoid thundering herd
            await new Promise((r) =>
                setTimeout(r, Math.floor(Math.random() * 60_000))
            );
            try {
                await renewGoogleCalendarWatch(userId);
            } catch (err) {
                console.error(
                    `[google-calendar] renew failed for user ${userId}:`,
                    err
                );
                Sentry.captureException(err, {
                    tags: { userId, job: "renewExpiringGoogleChannels" },
                });
                // Per-user errors don't break the loop — keep going.
            }
        }

        console.log(
            `[${new Date().toISOString()}] Google Calendar channel renewal complete: ${rows.length} channel(s) processed`
        );
    } catch (error) {
        console.error("Error running Google Calendar channel renewal:", error);
        Sentry.captureException(error);
    }
}

async function pollFallbackGoogleSync() {
    if (!API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED) return;

    try {
        console.log(
            `[${new Date().toISOString()}] Running Google Calendar poll fallback...`
        );

        const cutoff = new Date(Date.now() - 60 * 60 * 1000); // 1h ago
        const rows = await db
            .select({ userId: googleCalendarSyncTable.userId })
            .from(googleCalendarSyncTable)
            .where(
                and(
                    eq(
                        googleCalendarSyncTable.status,
                        GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE
                    ),
                    or(
                        isNull(googleCalendarSyncTable.lastIncrementalSyncAt),
                        lt(
                            googleCalendarSyncTable.lastIncrementalSyncAt,
                            cutoff
                        )
                    )
                )
            );

        for (const { userId } of rows) {
            try {
                await enqueueGoogleCalendarPull(userId);
            } catch (err) {
                console.error(
                    `[google-calendar] poll-fallback enqueue failed for user ${userId}:`,
                    err
                );
                Sentry.captureException(err);
            }
        }

        console.log(
            `[${new Date().toISOString()}] Google Calendar poll fallback complete: ${rows.length} user(s) enqueued`
        );
    } catch (error) {
        console.error("Error running Google Calendar poll fallback:", error);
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

    // Google Calendar channel renewal - daily at 03:15 UTC
    const renewChannelsTask = cron.schedule(
        "15 3 * * *",
        renewExpiringGoogleChannels,
        { timezone: "UTC" }
    );
    tasks.push(renewChannelsTask);
    console.log(
        "Registered: Google Calendar channel renewal (daily at 03:15 UTC)"
    );

    // Google Calendar poll fallback - hourly
    const pollFallbackTask = cron.schedule(
        "0 * * * *",
        pollFallbackGoogleSync,
        { timezone: "UTC" }
    );
    tasks.push(pollFallbackTask);
    console.log(
        "Registered: Google Calendar poll fallback (hourly at :00 UTC)"
    );
}

async function startCronWorker() {
    // The cron worker runs in its own process and needs its own pg-boss
    // connection in order to enqueue jobs (e.g. google-calendar-pull from
    // pollFallbackGoogleSync). Without this, getQueueService() returns an
    // uninitialized instance and addJob throws "Queue service not initialized".
    await initializeQueue();
    console.log("Queue service initialized for cron worker");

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

startCronWorker().catch((err) => {
    console.error("Cron worker startup failed:", err);
    Sentry.captureException(err);
    process.exit(1);
});

process.title = "cron-worker";
