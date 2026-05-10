import {
    GOOGLE_SYNC_STATUSES,
    QUEUE_NAMES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    googleCalendarSyncTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { getQueueService } from "@gloo-work-portal/queue";
import { addDays, format } from "date-fns";
import { eq } from "drizzle-orm";
import {
    GoogleCalendarNotConnectedError,
    GoogleCalendarTokenRevokedError,
} from "../calendar";
import {
    GoogleApiError,
    GoogleEventConflictError,
    GoogleEventNotFoundError,
    deleteEvent,
    getEvent,
    insertEvent,
    patchEvent,
    type GoogleEventInsertInput,
    type GoogleEventResource,
} from "./client";
import * as Sentry from "@sentry/node";
import { hasWriteScope, userIsAllowlisted } from "./scope";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type GoogleCalendarPushKind = "create" | "update" | "delete";

export type GoogleCalendarPushJobData = {
    kind: GoogleCalendarPushKind;
    entryId: string;
    // For deletes we capture identifiers AT enqueue time so the worker
    // can still delete from Google even if the row is gone (or if the
    // googleEventId was cleared during a race).
    googleEventId?: string;
    googleCalendarId?: string;
};

// ---------------------------------------------------------------------------
// Enqueue
// ---------------------------------------------------------------------------

/**
 * Enqueue a push job. Safe to call from any time-entry mutation handler — any
 * failure is swallowed + logged so a queue outage cannot break the
 * user-facing DB write.
 */
export async function enqueueGoogleCalendarPush(
    data: GoogleCalendarPushJobData
): Promise<void> {
    try {
        await getQueueService().addJob(QUEUE_NAMES.GOOGLE_CALENDAR_PUSH, data, {
            // Per-kind id. A naive `push:${entryId}` would let pg-boss drop a
            // queued `update` while a `create` is still active, leaving the
            // entry stale on Google until the user touches it again. Per-kind
            // keeps each verb independently runnable.
            id: `push:${data.kind}:${data.entryId}`,
            retries: 5,
        });
    } catch (err) {
        // Silent enqueue failures leave the entry's googleSyncStatus stuck
        // at whatever it was; the row UI then claims sync state that no
        // longer reflects reality. Surface to Sentry + flag the entry so
        // the UI shows ERROR.
        console.error("[google-calendar] enqueue push failed:", err);
        Sentry.captureException(err, {
            tags: {
                queue: QUEUE_NAMES.GOOGLE_CALENDAR_PUSH,
                entryId: data.entryId,
                kind: data.kind,
            },
        });
        await db
            .update(timeEntryTable)
            .set({
                googleSyncStatus: GOOGLE_SYNC_STATUSES.ERROR,
                googleSyncError: "Failed to queue sync — will retry",
            })
            .where(eq(timeEntryTable.id, data.entryId));
    }
}

// ---------------------------------------------------------------------------
// shouldSyncToGoogle
// ---------------------------------------------------------------------------

/**
 * Pure read — should this entry sync to Google right now?
 * See the 5 rules in the implementation comment.
 */
export async function shouldSyncToGoogle(args: {
    entryId: string;
}): Promise<boolean> {
    if (!API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED) return false;

    const [entry] = await db
        .select({
            id: timeEntryTable.id,
            userId: timeEntryTable.userId,
            isDeleted: timeEntryTable.isDeleted,
            isUnscheduled: timeEntryTable.isUnscheduled,
            createdAt: timeEntryTable.createdAt,
            updatedAt: timeEntryTable.updatedAt,
        })
        .from(timeEntryTable)
        .where(eq(timeEntryTable.id, args.entryId));

    if (!entry) return false;
    if (entry.isDeleted) return false;
    if (entry.isUnscheduled) return false;

    if (!userIsAllowlisted(entry.userId)) return false;

    const [user] = await db
        .select({
            googleAccessToken: users.googleAccessToken,
            googleRefreshToken: users.googleRefreshToken,
            googleScope: users.googleScope,
            googleConnectedAt: users.googleConnectedAt,
        })
        .from(users)
        .where(eq(users.id, entry.userId));

    if (!user) return false;
    if (!user.googleAccessToken || !user.googleRefreshToken) return false;
    if (!hasWriteScope(user.googleScope)) return false;
    if (!user.googleConnectedAt) return false;

    // No-backfill rule: only entries created/updated AT or AFTER the connect
    // moment sync.
    const connectedAt = user.googleConnectedAt.getTime();
    const created = entry.createdAt?.getTime() ?? 0;
    const updated = entry.updatedAt?.getTime() ?? 0;
    if (created < connectedAt && updated < connectedAt) return false;

    return true;
}

// ---------------------------------------------------------------------------
// Job processor
// ---------------------------------------------------------------------------

type TimeEntryRow = typeof timeEntryTable.$inferSelect;

function nextDayDate(date: string): string {
    // date is YYYY-MM-DD. addDays expects a Date; we parse as UTC midnight to
    // avoid TZ drift, then format back as YYYY-MM-DD.
    const [y, m, d] = date.split("-").map(Number);
    const next = addDays(new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1)), 1);
    return format(next, "yyyy-MM-dd");
}

function combineDateAndTime(date: string, time: string): string {
    // Google accepts a dateTime without an explicit offset when an explicit
    // `timeZone` field is also provided. We normalise the time to HH:MM:SS.
    const t = time.length === 5 ? `${time}:00` : time;
    return `${date}T${t}`;
}

function buildEventPayload(entry: TimeEntryRow): GoogleEventInsertInput {
    const payload: GoogleEventInsertInput = {
        summary: entry.title,
        description: entry.description ?? undefined,
        location: entry.location ?? undefined,
        transparency: "opaque",
        start: {},
        end: {},
        extendedProperties: {
            private: {
                "gloo.source": "work-portal",
                "gloo.entryId": entry.id,
                "gloo.version": String((entry.googleVersion ?? 0) + 1),
            },
        },
    };

    if (entry.allDay) {
        payload.start = { date: entry.date };
        payload.end = { date: nextDayDate(entry.date) };
    } else {
        if (!entry.startTime || !entry.endTime) {
            throw new Error(
                `Entry ${entry.id} is timed but startTime/endTime is null`
            );
        }
        payload.start = {
            dateTime: combineDateAndTime(entry.date, entry.startTime),
            timeZone: entry.timezone,
        };
        payload.end = {
            dateTime: combineDateAndTime(entry.date, entry.endTime),
            timeZone: entry.timezone,
        };
    }

    return payload;
}

async function loadEntry(entryId: string): Promise<TimeEntryRow | undefined> {
    const [row] = await db
        .select()
        .from(timeEntryTable)
        .where(eq(timeEntryTable.id, entryId));
    return row;
}

async function loadCalendarIdForUser(userId: string): Promise<string> {
    const [row] = await db
        .select({ calendarId: googleCalendarSyncTable.calendarId })
        .from(googleCalendarSyncTable)
        .where(eq(googleCalendarSyncTable.userId, userId));
    return row?.calendarId ?? "primary";
}

async function setEntryStatus(
    entryId: string,
    status: (typeof GOOGLE_SYNC_STATUSES)[keyof typeof GOOGLE_SYNC_STATUSES],
    errorMessage?: string | null
): Promise<void> {
    await db
        .update(timeEntryTable)
        .set({
            googleSyncStatus: status,
            googleSyncError: errorMessage ?? null,
        })
        .where(eq(timeEntryTable.id, entryId));
}

async function applyInsertSuccess(
    entry: TimeEntryRow,
    calendarId: string,
    response: GoogleEventResource
): Promise<void> {
    await db
        .update(timeEntryTable)
        .set({
            googleEventId: response.id,
            googleCalendarId: calendarId,
            googleEtag: response.etag,
            googleVersion: (entry.googleVersion ?? 0) + 1,
            googleLastPushedAt: new Date(),
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
        })
        .where(eq(timeEntryTable.id, entry.id));
}

async function applyPatchSuccess(
    entry: TimeEntryRow,
    response: GoogleEventResource
): Promise<void> {
    await db
        .update(timeEntryTable)
        .set({
            googleEtag: response.etag,
            googleVersion: (entry.googleVersion ?? 0) + 1,
            googleLastPushedAt: new Date(),
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
        })
        .where(eq(timeEntryTable.id, entry.id));
}

async function applyDeleteSuccess(entryId: string): Promise<void> {
    await db
        .update(timeEntryTable)
        .set({
            googleEtag: null,
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
            googleLastPushedAt: new Date(),
        })
        .where(eq(timeEntryTable.id, entryId));
}

async function performInsert(
    entry: TimeEntryRow,
    calendarId: string
): Promise<void> {
    const payload = buildEventPayload(entry);
    const resp = await insertEvent(entry.userId, calendarId, payload);
    await applyInsertSuccess(entry, calendarId, resp);
}

async function performPatchWithRetryOn412(
    entry: TimeEntryRow,
    calendarId: string,
    eventId: string
): Promise<void> {
    const payload = buildEventPayload(entry);
    try {
        const resp = await patchEvent(
            entry.userId,
            calendarId,
            eventId,
            payload,
            entry.googleEtag ?? undefined
        );
        await applyPatchSuccess(entry, resp);
    } catch (err) {
        if (err instanceof GoogleEventConflictError) {
            // Refetch + retry once with the fresh etag.
            const fresh = await getEvent(entry.userId, calendarId, eventId);
            const resp = await patchEvent(
                entry.userId,
                calendarId,
                eventId,
                payload,
                fresh.etag
            );
            await applyPatchSuccess(entry, resp);
            return;
        }
        throw err;
    }
}

async function performDeleteWithRetryOn412(
    userId: string,
    calendarId: string,
    eventId: string,
    etag: string | undefined
): Promise<void> {
    try {
        await deleteEvent(userId, calendarId, eventId, etag);
    } catch (err) {
        if (err instanceof GoogleEventConflictError) {
            const fresh = await getEvent(userId, calendarId, eventId);
            await deleteEvent(userId, calendarId, eventId, fresh.etag);
            return;
        }
        if (err instanceof GoogleEventNotFoundError) {
            // Already gone — that's success for a delete.
            return;
        }
        throw err;
    }
}

/**
 * Job processor — registered by apps/api worker.
 *
 * Note: an `update` job whose entry now has `isUnscheduled=true` is treated
 * here as a delete (using the row's googleEventId/googleCalendarId). This
 * mirrors the "scheduled → unscheduled" transition in the source enqueue
 * site without requiring the caller to know about it.
 */
export async function processGoogleCalendarPushJob(job: {
    id: string;
    data: GoogleCalendarPushJobData;
}): Promise<void> {
    const {
        kind,
        entryId,
        googleEventId: payloadEventId,
        googleCalendarId: payloadCalendarId,
    } = job.data;

    const entry = await loadEntry(entryId);

    // -----------------------------------------------------------------
    // Race: entry hard-deleted before this job ran.
    // -----------------------------------------------------------------
    if (!entry) {
        // Hard-delete race. We cannot resolve a userId without the row, so we
        // cannot mint a fresh Google access token. Best we can do is log and
        // exit cleanly — Google will eventually evict orphaned events on the
        // user's calendar through the normal sync channel.
        console.log(
            `[google-calendar] entry ${entryId} not found; skipping ${kind} job (payloadEventId=${payloadEventId ?? "none"})`
        );
        return;
    }

    // -----------------------------------------------------------------
    // Re-check eligibility (state may have changed since enqueue).
    // -----------------------------------------------------------------
    const ok = await shouldSyncToGoogle({ entryId });
    if (!ok) {
        if (kind === "delete") {
            // For delete we can still proceed if we have identifiers AND the
            // user still has tokens connected. shouldSyncToGoogle returned
            // false for the entry, but tokens may still be present.
            const [user] = await db
                .select({
                    googleAccessToken: users.googleAccessToken,
                    googleRefreshToken: users.googleRefreshToken,
                })
                .from(users)
                .where(eq(users.id, entry.userId));

            const eventId = payloadEventId ?? entry.googleEventId ?? undefined;
            const calId =
                payloadCalendarId ?? entry.googleCalendarId ?? undefined;

            if (
                user?.googleAccessToken &&
                user?.googleRefreshToken &&
                eventId &&
                calId
            ) {
                try {
                    await performDeleteWithRetryOn412(
                        entry.userId,
                        calId,
                        eventId,
                        entry.googleEtag ?? undefined
                    );
                    await applyDeleteSuccess(entry.id);
                    return;
                } catch (err) {
                    await handleProcessingError(entry, err, "delete");
                    return;
                }
            }
            await setEntryStatus(
                entry.id,
                GOOGLE_SYNC_STATUSES.STALE,
                "Reconnect Google Calendar"
            );
            return;
        }

        await setEntryStatus(entry.id, GOOGLE_SYNC_STATUSES.STALE);
        return;
    }

    // -----------------------------------------------------------------
    // "scheduled → unscheduled" transition — treat update as delete.
    // -----------------------------------------------------------------
    let effectiveKind = kind;
    if (effectiveKind === "update" && entry.isUnscheduled) {
        effectiveKind = "delete";
    }

    // Mark pending (UI shows "Syncing…").
    await setEntryStatus(entry.id, GOOGLE_SYNC_STATUSES.PENDING);

    const calendarId =
        entry.googleCalendarId ??
        payloadCalendarId ??
        (await loadCalendarIdForUser(entry.userId));

    try {
        if (effectiveKind === "delete") {
            const eventId = entry.googleEventId ?? payloadEventId ?? undefined;
            if (!eventId) {
                console.log(
                    `[google-calendar] delete for entry ${entry.id}: no googleEventId — nothing to do`
                );
                await applyDeleteSuccess(entry.id);
                return;
            }
            await performDeleteWithRetryOn412(
                entry.userId,
                calendarId,
                eventId,
                entry.googleEtag ?? undefined
            );
            await applyDeleteSuccess(entry.id);
            return;
        }

        if (effectiveKind === "create") {
            await performInsert(entry, calendarId);
            return;
        }

        // effectiveKind === "update"
        if (!entry.googleEventId) {
            // Race — original create job hadn't run yet. Treat as create.
            await performInsert(entry, calendarId);
            return;
        }

        try {
            await performPatchWithRetryOn412(
                entry,
                calendarId,
                entry.googleEventId
            );
        } catch (err) {
            if (err instanceof GoogleEventNotFoundError) {
                // Google lost the event — re-create.
                console.log(
                    `[google-calendar] event ${entry.googleEventId} not found on update; recreating`
                );
                await performInsert(entry, calendarId);
                return;
            }
            throw err;
        }
    } catch (err) {
        await handleProcessingError(entry, err, effectiveKind);
    }
}

async function handleProcessingError(
    entry: TimeEntryRow,
    err: unknown,
    kind: GoogleCalendarPushKind
): Promise<void> {
    if (
        err instanceof GoogleCalendarNotConnectedError ||
        err instanceof GoogleCalendarTokenRevokedError
    ) {
        await setEntryStatus(
            entry.id,
            GOOGLE_SYNC_STATUSES.STALE,
            "Reconnect Google Calendar"
        );
        console.log(
            `[google-calendar] ${kind} for entry ${entry.id}: tokens missing/revoked — marked stale`
        );
        return;
    }

    if (err instanceof GoogleApiError) {
        // Rate-limit retries already exhausted by client wrapper, or other
        // Google-side error → mark error and re-throw so pg-boss can retry.
        const message = err.message.slice(0, 500);
        await setEntryStatus(entry.id, GOOGLE_SYNC_STATUSES.ERROR, message);
        throw err;
    }

    if (err instanceof Error) {
        await setEntryStatus(
            entry.id,
            GOOGLE_SYNC_STATUSES.ERROR,
            err.message.slice(0, 500)
        );
        throw err;
    }

    await setEntryStatus(entry.id, GOOGLE_SYNC_STATUSES.ERROR, "Unknown error");
    throw err;
}
