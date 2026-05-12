import { GOOGLE_CALENDAR_SYNC_STATUSES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { googleCalendarSyncTable } from "@gloo-work-portal/db/schemas";
import {
    enqueueGoogleCalendarPull,
    stopGoogleCalendarWatch,
} from "@gloo-work-portal/routes/functions/google-calendar";
import { decryptKey } from "@gloo-work-portal/utils/encryption";
import * as Sentry from "@sentry/node";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { timingSafeEqual } from "node:crypto";

const googleCalendarWebhookRoutes = new Hono();

/**
 * Google Calendar push notifications. Google requires a 200 within 10s and
 * will exponentially back off — and ultimately tear down the channel — on
 * non-2xx responses. So this handler ALWAYS returns 200, even on validation
 * failures, and pushes the heavy lifting onto the queue.
 *
 * Security model:
 *   - The `X-Goog-Channel-Token` header carries our pre-shared secret;
 *     we compare it constant-time against the decrypted value on the row.
 *   - Mismatches are logged but answered with 200 to avoid leaking which
 *     channel-ids are valid.
 */
googleCalendarWebhookRoutes.post("/calendar/google/webhook", async (c) => {
    const channelId = c.req.header("X-Goog-Channel-ID");
    const resourceState = c.req.header("X-Goog-Resource-State");
    const incomingToken = c.req.header("X-Goog-Channel-Token");
    const expirationHeader = c.req.header("X-Goog-Channel-Expiration");

    if (!channelId) {
        console.warn("[google-calendar] webhook missing X-Goog-Channel-ID");
        return c.text("ok", 200);
    }

    const [syncRow] = await db
        .select()
        .from(googleCalendarSyncTable)
        .where(eq(googleCalendarSyncTable.channelId, channelId));

    if (!syncRow) {
        return c.text("ok", 200);
    }

    // Constant-time channel-token validation.
    if (!syncRow.channelToken || !incomingToken) {
        console.warn(
            `[google-calendar] webhook for channel ${channelId} missing token`
        );
        return c.text("ok", 200);
    }
    let storedToken: string;
    try {
        storedToken = decryptKey(syncRow.channelToken);
    } catch (err) {
        // Decrypt failure means our key rotated or the ciphertext is corrupt.
        // Always 200 (don't expose to attacker), but capture so we notice.
        console.warn(
            `[google-calendar] webhook for channel ${channelId} could not decrypt stored token:`,
            err
        );
        Sentry.captureException(err, {
            tags: {
                area: "google-calendar-webhook",
                reason: "decrypt_failed",
                channelId,
            },
        });
        return c.text("ok", 200);
    }
    const incomingBuf = Buffer.from(incomingToken);
    const storedBuf = Buffer.from(storedToken);
    if (incomingBuf.length !== storedBuf.length) {
        console.warn(
            `[google-calendar] webhook for channel ${channelId}: token length mismatch`
        );
        Sentry.captureMessage("google-calendar webhook token length mismatch", {
            level: "warning",
            tags: { channelId },
        });
        return c.text("ok", 200);
    }
    if (!timingSafeEqual(incomingBuf, storedBuf)) {
        console.warn(
            `[google-calendar] webhook for channel ${channelId}: token mismatch`
        );
        Sentry.captureMessage("google-calendar webhook token mismatch", {
            level: "warning",
            tags: { channelId },
        });
        return c.text("ok", 200);
    }

    // Drift safety: opportunistically extend channelExpiresAt if Google's
    // value is meaningfully (>60s) later than ours. Without the threshold we
    // would write on every notification during steady-state.
    if (expirationHeader) {
        const ms = Number(expirationHeader);
        if (Number.isFinite(ms) && ms > 0) {
            const headerExpires = new Date(ms);
            const drift =
                headerExpires.getTime() -
                (syncRow.channelExpiresAt?.getTime() ?? 0);
            if (drift > 60_000) {
                await db
                    .update(googleCalendarSyncTable)
                    .set({ channelExpiresAt: headerExpires })
                    .where(eq(googleCalendarSyncTable.channelId, channelId));
            }
        }
    }

    if (resourceState === "sync") {
        // Initial handshake — Google sends one of these as soon as the channel
        // is created. Nothing to do.
        return c.text("ok", 200);
    }

    if (resourceState === "exists") {
        // If we can't enqueue, return 5xx so Google retries the notification.
        // Returning 200 here would silently lose the change until the hourly
        // poll fallback (or the next user-side edit) catches up.
        try {
            await enqueueGoogleCalendarPull(syncRow.userId);
        } catch (err) {
            console.error(
                `[google-calendar] webhook for user ${syncRow.userId}: enqueue pull failed:`,
                err
            );
            return c.text("queue unavailable", 503);
        }
        return c.text("ok", 200);
    }

    if (resourceState === "not_exists") {
        console.warn(
            `[google-calendar] webhook for channel ${channelId}: resource gone`
        );
        // Google says the calendar resource is gone — user deleted their
        // primary calendar (rare) or worse. This is a sticky error that
        // needs investigation, not just a row update.
        Sentry.captureMessage(
            "google-calendar webhook resource_state=not_exists",
            {
                level: "warning",
                tags: { channelId, userId: syncRow.userId },
            }
        );
        await db
            .update(googleCalendarSyncTable)
            .set({
                status: GOOGLE_CALENDAR_SYNC_STATUSES.ERROR,
                lastError: "Google calendar resource gone",
            })
            .where(eq(googleCalendarSyncTable.userId, syncRow.userId));
        try {
            await stopGoogleCalendarWatch(syncRow.userId);
        } catch (err) {
            console.warn(
                `[google-calendar] webhook stopWatch failed for user ${syncRow.userId}:`,
                err
            );
        }
        return c.text("ok", 200);
    }

    return c.text("ok", 200);
});

export { googleCalendarWebhookRoutes };
