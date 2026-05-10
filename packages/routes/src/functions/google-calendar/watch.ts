import {
    GOOGLE_CALENDAR_SYNC_STATUSES,
    QUEUE_NAMES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { googleCalendarSyncTable } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { getQueueService } from "@gloo-work-portal/queue";
import { decryptKey, encryptKey } from "@gloo-work-portal/utils/encryption";
import * as crypto from "crypto";
import { eq, sql } from "drizzle-orm";

import {
    GoogleCalendarNotConnectedError,
    GoogleCalendarTokenRevokedError,
} from "../calendar";
import { GoogleApiError, stopChannel, watchEvents } from "./client";

// Google watch channels can live up to 7 days. We request the maximum so a
// missed renewal still leaves multiple days of notifications.
const WATCH_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
// After this many consecutive watch failures we move the row into ERROR.
const MAX_WATCH_ERROR_COUNT = 5;

type SyncRow = typeof googleCalendarSyncTable.$inferSelect;

type WatchFailureReason =
    | "not-connected"
    | "auth-error"
    | "api-error"
    | "unknown";

function buildWebhookAddress(): string {
    return `${API_ENV.API_PUBLIC_URL}/v1/calendar/google/webhook`;
}

function generateChannelId(): string {
    return crypto.randomUUID();
}

function generateChannelToken(): string {
    // 32 bytes of entropy as hex (64 chars). Google channel tokens must be
    // ASCII and ≤ 256 chars, so hex is the safest choice.
    return crypto.randomBytes(32).toString("hex");
}

function parseExpiration(expiration: string | undefined): Date | null {
    if (!expiration) return null;
    const ms = Number(expiration);
    if (!Number.isFinite(ms) || ms <= 0) return null;
    return new Date(ms);
}

async function loadSyncRow(userId: string): Promise<SyncRow | undefined> {
    const [row] = await db
        .select()
        .from(googleCalendarSyncTable)
        .where(eq(googleCalendarSyncTable.userId, userId));
    return row;
}

/**
 * Best-effort enqueue of an initial pull so the pull worker can fetch a
 * fresh `syncToken` for this user. Failures are logged but do NOT fail the
 * connect flow — the next webhook delivery or hourly poll will reseed.
 */
async function enqueueInitialPull(userId: string): Promise<void> {
    try {
        await getQueueService().addJob(
            QUEUE_NAMES.GOOGLE_CALENDAR_PULL,
            { userId },
            { id: `pull:${userId}:initial`, retries: 3 }
        );
    } catch (err) {
        console.error(
            `[google-calendar] enqueue initial pull for user ${userId} failed:`,
            err
        );
    }
}

async function recordWatchError(
    userId: string,
    message: string
): Promise<void> {
    // Atomic increment + escalate-to-error via SQL so concurrent failures
    // don't lose increments. UPSERT on the unique userId so a race with
    // startGoogleCalendarWatch's insert path doesn't throw.
    const truncated = message.slice(0, 500);
    await db
        .insert(googleCalendarSyncTable)
        .values({
            userId,
            calendarId: "primary",
            lastError: truncated,
            errorCount: 1,
            status: GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE,
        })
        .onConflictDoUpdate({
            target: googleCalendarSyncTable.userId,
            set: {
                lastError: truncated,
                errorCount: sql`${googleCalendarSyncTable.errorCount} + 1`,
                status: sql`CASE WHEN ${googleCalendarSyncTable.errorCount} + 1 >= ${MAX_WATCH_ERROR_COUNT} THEN ${GOOGLE_CALENDAR_SYNC_STATUSES.ERROR} ELSE ${googleCalendarSyncTable.status} END`,
            },
        });
}

/**
 * Map an arbitrary thrown error from the Google client into our
 * `WatchFailureReason` taxonomy. Records the error on the sync row when it
 * isn't simply "user has not connected yet".
 */
async function classifyWatchError(
    userId: string,
    err: unknown
): Promise<{ reason: WatchFailureReason; message: string }> {
    if (err instanceof GoogleCalendarNotConnectedError) {
        return {
            reason: "not-connected",
            message: "User has no Google Calendar tokens connected",
        };
    }
    if (err instanceof GoogleCalendarTokenRevokedError) {
        const message = err.message;
        await recordWatchError(userId, message);
        return { reason: "auth-error", message };
    }
    if (err instanceof GoogleApiError) {
        const message = err.message;
        await recordWatchError(userId, message);
        const reason: WatchFailureReason =
            err.status === 401 || err.status === 403
                ? "auth-error"
                : "api-error";
        return { reason, message };
    }
    const message = err instanceof Error ? err.message : "Unknown error";
    await recordWatchError(userId, message);
    return { reason: "unknown", message };
}

// ---------------------------------------------------------------------------
// startGoogleCalendarWatch
// ---------------------------------------------------------------------------

export type StartGoogleCalendarWatchResult =
    | {
          ok: true;
          channelId: string;
          resourceId: string;
          expiresAt: Date;
          calendarId: string;
      }
    | { ok: false; reason: WatchFailureReason; message: string };

/**
 * Idempotent: if an active, non-expired channel already exists for this user
 * we return its descriptor without re-watching. Otherwise we resolve the
 * user's calendar id (defaulting to "primary"), generate a UUID channel id
 * and a fresh shared-secret token, call `events.watch`, UPSERT the sync row
 * (token encrypted at rest), and enqueue an initial pull so `syncToken` gets
 * seeded on the worker's first run.
 *
 * 401/403 responses from Google are categorised as `auth-error` and the row
 * is moved into ERROR status after `MAX_WATCH_ERROR_COUNT` consecutive
 * failures so the UI can surface "Reconnect Google Calendar".
 */
export async function startGoogleCalendarWatch(
    userId: string
): Promise<StartGoogleCalendarWatchResult> {
    // Short-circuit if there's already an active, non-expired channel.
    const existing = await loadSyncRow(userId);
    if (
        existing &&
        existing.status === GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE &&
        existing.channelId &&
        existing.channelResourceId &&
        existing.channelExpiresAt &&
        existing.channelExpiresAt.getTime() > Date.now()
    ) {
        return {
            ok: true,
            channelId: existing.channelId,
            resourceId: existing.channelResourceId,
            expiresAt: existing.channelExpiresAt,
            calendarId: existing.calendarId,
        };
    }

    // We use the literal "primary" alias for the calendar id rather than
    // resolving to the email-form id via calendars.get. The narrower
    // calendar.events.owned scope we request does NOT cover the calendars.*
    // endpoints, so calendars.get returns 403 insufficient_scope. The
    // events.* endpoints (watch / list / insert / patch / delete) all accept
    // "primary" as a literal alias for the user's primary calendar, so
    // skipping the resolution costs us nothing.
    const calendarId = existing?.calendarId ?? "primary";

    // Generate channel descriptor and call events.watch.
    const channelId = generateChannelId();
    const channelToken = generateChannelToken();
    const expirationMs = Date.now() + WATCH_DURATION_MS;

    let watchResponse;
    try {
        watchResponse = await watchEvents(userId, calendarId, {
            channelId,
            address: buildWebhookAddress(),
            token: channelToken,
            expirationMs,
        });
    } catch (err) {
        const { reason, message } = await classifyWatchError(userId, err);
        return { ok: false, reason, message };
    }

    // Persist the new channel state.
    const expiresAt =
        parseExpiration(watchResponse.expiration) ?? new Date(expirationMs);
    const encryptedToken = encryptKey(channelToken);
    const syncRowValues = {
        channelId: watchResponse.id,
        channelResourceId: watchResponse.resourceId,
        channelToken: encryptedToken,
        channelExpiresAt: expiresAt,
        status: GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE,
        lastError: null,
        errorCount: 0,
    } as const;

    // UPSERT on the unique userId so a concurrent recordWatchError insert
    // can't throw a unique-constraint error here.
    await db
        .insert(googleCalendarSyncTable)
        .values({
            userId,
            calendarId,
            ...syncRowValues,
        })
        .onConflictDoUpdate({
            target: googleCalendarSyncTable.userId,
            set: { calendarId, ...syncRowValues },
        });

    // Seed the initial pull so syncToken gets populated.
    await enqueueInitialPull(userId);

    return {
        ok: true,
        channelId: watchResponse.id,
        resourceId: watchResponse.resourceId,
        expiresAt,
        calendarId,
    };
}

// ---------------------------------------------------------------------------
// renewGoogleCalendarWatch
// ---------------------------------------------------------------------------

export type RenewGoogleCalendarWatchResult =
    | { ok: true; channelId: string; resourceId: string; expiresAt: Date }
    | {
          ok: false;
          reason: WatchFailureReason | "no-sync-row";
          message: string;
      };

/**
 * Roll a user's watch channel forward without dropping notifications.
 *
 * Order of operations is critical:
 *   1. Create a NEW channel (new UUID, new token) and persist it.
 *   2. THEN best-effort stop the OLD channel.
 * If we stopped the old channel first and the new watch failed, we'd miss
 * webhook notifications for the gap. The other direction can at worst leave
 * a stale channel briefly active — Google will tear it down at expiry.
 */
export async function renewGoogleCalendarWatch(
    userId: string
): Promise<RenewGoogleCalendarWatchResult> {
    const existing = await loadSyncRow(userId);
    if (!existing) {
        return {
            ok: false,
            reason: "no-sync-row",
            message: `No google_calendar_sync row for user ${userId}`,
        };
    }

    const calendarId = existing.calendarId || "primary";
    // Snapshot the old descriptor BEFORE we mutate the row.
    const oldChannelId = existing.channelId;
    const oldResourceId = existing.channelResourceId;

    // 1. Create the new channel.
    const newChannelToken = generateChannelToken();
    const expirationMs = Date.now() + WATCH_DURATION_MS;

    let watchResponse;
    try {
        watchResponse = await watchEvents(userId, calendarId, {
            channelId: generateChannelId(),
            address: buildWebhookAddress(),
            token: newChannelToken,
            expirationMs,
        });
    } catch (err) {
        const { reason, message } = await classifyWatchError(userId, err);
        return { ok: false, reason, message };
    }

    // 2. Persist the new channel — point of no return, before we touch the
    //    old one.
    const expiresAt =
        parseExpiration(watchResponse.expiration) ?? new Date(expirationMs);

    await db
        .update(googleCalendarSyncTable)
        .set({
            channelId: watchResponse.id,
            channelResourceId: watchResponse.resourceId,
            channelToken: encryptKey(newChannelToken),
            channelExpiresAt: expiresAt,
            status: GOOGLE_CALENDAR_SYNC_STATUSES.ACTIVE,
            lastError: null,
            errorCount: 0,
        })
        .where(eq(googleCalendarSyncTable.userId, userId));

    // 3. Stop the old channel — best effort, never fail the renewal on this.
    if (oldChannelId && oldResourceId && oldChannelId !== watchResponse.id) {
        try {
            await stopChannel(userId, oldChannelId, oldResourceId);
        } catch (err) {
            console.warn(
                `[google-calendar] failed to stop old channel ${oldChannelId} for user ${userId} (continuing):`,
                err
            );
        }
    }

    return {
        ok: true,
        channelId: watchResponse.id,
        resourceId: watchResponse.resourceId,
        expiresAt,
    };
}

// ---------------------------------------------------------------------------
// stopGoogleCalendarWatch
// ---------------------------------------------------------------------------

/**
 * Idempotent. Safe to call when:
 *   - the sync row has no channel (no-op)
 *   - the channel was already stopped on Google's side (404 → swallowed)
 *   - tokens have been revoked (we still clear local channel state)
 *
 * Always clears `channelId` / `channelResourceId` / `channelToken` /
 * `channelExpiresAt` on the row, regardless of whether the upstream stop
 * succeeded — so the row never points at a dead channel.
 */
export async function stopGoogleCalendarWatch(userId: string): Promise<void> {
    const existing = await loadSyncRow(userId);
    if (!existing) return;

    const { channelId, channelResourceId, channelToken } = existing;

    // Surface a corrupted token in logs without blocking the stop on it.
    if (channelToken) {
        try {
            decryptKey(channelToken);
        } catch (err) {
            console.warn(
                `[google-calendar] could not decrypt stored channel token for user ${userId} (continuing):`,
                err
            );
        }
    }

    if (channelId && channelResourceId) {
        try {
            await stopChannel(userId, channelId, channelResourceId);
        } catch (err) {
            if (
                err instanceof GoogleCalendarNotConnectedError ||
                err instanceof GoogleCalendarTokenRevokedError
            ) {
                console.log(
                    `[google-calendar] tokens missing/revoked while stopping channel for user ${userId}; clearing local state`
                );
            } else {
                console.warn(
                    `[google-calendar] failed to stop channel ${channelId} for user ${userId} (continuing):`,
                    err
                );
            }
        }
    }

    await db
        .update(googleCalendarSyncTable)
        .set({
            channelId: null,
            channelResourceId: null,
            channelToken: null,
            channelExpiresAt: null,
            // Clear syncToken too — without this, a reconnect would resume
            // against Google's old token and immediately 410, forcing an
            // unnecessary full resync. Better to start fresh.
            syncToken: null,
            status: GOOGLE_CALENDAR_SYNC_STATUSES.DISCONNECTED,
        })
        .where(eq(googleCalendarSyncTable.userId, userId));
}
