import {
    GOOGLE_CALENDAR_SYNC_STATUSES,
    GOOGLE_SYNC_STATUSES,
    QUEUE_NAMES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    googleCalendarSyncTable,
    timeEntryTable,
} from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { getQueueService } from "@gloo-work-portal/queue";
import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";

import {
    GoogleCalendarNotConnectedError,
    GoogleCalendarTokenRevokedError,
} from "../calendar";
import * as Sentry from "@sentry/node";
import {
    GoogleSyncTokenExpiredError,
    listEvents,
    type GoogleEventResource,
    type ListEventsResponse,
} from "./client";
import { userIsAllowlisted } from "./scope";

export type GoogleCalendarPullJobData = { userId: string };

type SyncRow = typeof googleCalendarSyncTable.$inferSelect;
type TimeEntryRow = typeof timeEntryTable.$inferSelect;

// Defensive cap so a runaway sync can't exhaust API quota; the next webhook
// or poll-fallback run will pick up where we left off.
const MAX_PAGES = 50;
const PAGE_SIZE = 250;

/**
 * Enqueue a pull. Throws on queue failure so the caller (webhook receiver)
 * can return 5xx and let Google retry, instead of silently losing the
 * notification. Background callers (e.g. the cron poll fallback) should
 * wrap in try/catch — the next tick will re-enqueue anyway.
 */
export async function enqueueGoogleCalendarPull(userId: string): Promise<void> {
    await getQueueService().addJob(
        QUEUE_NAMES.GOOGLE_CALENDAR_PULL,
        { userId },
        { id: `pull:${userId}`, retries: 3 }
    );
}

async function loadSyncRow(userId: string): Promise<SyncRow | undefined> {
    const [row] = await db
        .select()
        .from(googleCalendarSyncTable)
        .where(eq(googleCalendarSyncTable.userId, userId));
    return row;
}

async function loadEntryByGoogleEventId(
    userId: string,
    googleEventId: string
): Promise<TimeEntryRow | undefined> {
    const [row] = await db
        .select()
        .from(timeEntryTable)
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                eq(timeEntryTable.googleEventId, googleEventId)
            )
        );
    return row;
}

async function loadEntryById(
    userId: string,
    entryId: string
): Promise<TimeEntryRow | undefined> {
    const [row] = await db
        .select()
        .from(timeEntryTable)
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                eq(timeEntryTable.id, entryId)
            )
        );
    return row;
}

// ---------------------------------------------------------------------------
// Time parsing
// ---------------------------------------------------------------------------

/**
 * Pull `{ date, time }` out of an RFC3339 dateTime literally — i.e. without
 * normalising through `Date` (which would re-render in UTC). Google sends the
 * wall-clock for the calendar's timezone in the literal portion of the
 * string, with the offset/Z appended.
 *
 * Returns null on malformed input rather than silently defaulting — callers
 * should mark the row as a parse error rather than corrupt it with bogus
 * defaults.
 */
function parseRFC3339Parts(
    dateTime: string
): { date: string; time: string } | null {
    const match = dateTime.match(
        /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2})?)/
    );
    if (!match) return null;
    const time = match[2]!.length === 5 ? `${match[2]}:00` : match[2]!;
    return { date: match[1]!, time };
}

/**
 * Compute hours between two RFC3339 instants. Uses the full timestamps (not
 * just time-of-day) so cross-midnight events get the correct duration.
 * Returns null if either side is unparseable or end <= start.
 */
function durationHoursBetween(
    startDateTime: string,
    endDateTime: string
): string | null {
    const start = new Date(startDateTime).getTime();
    const end = new Date(endDateTime).getTime();
    if (!isFinite(start) || !isFinite(end) || end <= start) return null;
    const hours = (end - start) / 3_600_000;
    return (Math.round(hours * 100) / 100).toFixed(2);
}

type ParsedTimes =
    | {
          allDay: true;
          date: string;
          startTime: null;
          endTime: null;
          timezone: string;
          durationInHours: string;
      }
    | {
          allDay: false;
          date: string;
          startTime: string;
          endTime: string;
          timezone: string;
          durationInHours: string;
      };

function parseGooEventTimes(
    event: GoogleEventResource,
    localTimezone: string
): ParsedTimes | null {
    const start = event.start;
    const end = event.end;
    if (!start || !end) return null;

    if (start.date && !start.dateTime) {
        // All-day. Google's `end.date` is exclusive. Single-day all-day events
        // are end.date = start.date + 1; multi-day all-day events span more.
        // Our schema's `time_range_check` caps durationInHours at 24, so we
        // can only represent single-day all-day events. Reject the rest.
        if (!end.date) return null;
        const startMs = Date.parse(`${start.date}T00:00:00Z`);
        const endMs = Date.parse(`${end.date}T00:00:00Z`);
        const dayMs = 24 * 60 * 60 * 1000;
        if (
            !isFinite(startMs) ||
            !isFinite(endMs) ||
            endMs - startMs !== dayMs
        ) {
            return null;
        }
        return {
            allDay: true,
            date: start.date,
            startTime: null,
            endTime: null,
            timezone: localTimezone,
            durationInHours: "24.00",
        };
    }

    if (!start.dateTime || !end.dateTime) return null;

    // Compute duration from the full RFC3339 instants — using only time-of-day
    // would give the wrong answer for events that cross midnight.
    const dur = durationHoursBetween(start.dateTime, end.dateTime);
    if (!dur) return null;

    const startParts = parseRFC3339Parts(start.dateTime);
    const endParts = parseRFC3339Parts(end.dateTime);
    if (!startParts || !endParts) return null;

    // Our schema stores a single date + start/end times. We can't represent
    // a multi-day timed event (e.g. 23:00 → 02:00 next day) — `time_range_check`
    // requires durationInHours <= 24 AND endTime > startTime on the same date.
    // Reject anything that crosses midnight; the caller logs and skips.
    if (startParts.date !== endParts.date) return null;

    return {
        allDay: false,
        date: startParts.date,
        startTime: startParts.time,
        endTime: endParts.time,
        timezone: start.timeZone ?? localTimezone,
        durationInHours: dur,
    };
}

// ---------------------------------------------------------------------------
// 410 GONE recovery
// ---------------------------------------------------------------------------

async function markEntriesForReSync(userId: string): Promise<void> {
    await db
        .update(timeEntryTable)
        .set({
            googleSyncStatus: GOOGLE_SYNC_STATUSES.ERROR,
            googleSyncError: "syncToken expired — repairing",
        })
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                isNotNull(timeEntryTable.googleEventId)
            )
        );
}

async function clearSyncToken(userId: string): Promise<void> {
    await db
        .update(googleCalendarSyncTable)
        .set({ syncToken: null })
        .where(eq(googleCalendarSyncTable.userId, userId));
}

// ---------------------------------------------------------------------------
// Single-event apply
// ---------------------------------------------------------------------------

function isOurEvent(event: GoogleEventResource): boolean {
    return event.extendedProperties?.private?.["gloo.source"] === "work-portal";
}

async function tryReParingByEntryId(
    event: GoogleEventResource,
    syncRow: SyncRow
): Promise<boolean> {
    const entryId = event.extendedProperties?.private?.["gloo.entryId"];
    if (!entryId) return false;

    const local = await loadEntryById(syncRow.userId, entryId);
    if (!local || local.googleEventId) return false;

    const incomingVersion = parseInt(
        event.extendedProperties?.private?.["gloo.version"] ?? "0",
        10
    );

    await db
        .update(timeEntryTable)
        .set({
            googleEventId: event.id,
            googleCalendarId: syncRow.calendarId,
            googleEtag: event.etag,
            googleVersion: Number.isFinite(incomingVersion)
                ? incomingVersion
                : 0,
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
            googleLastPulledAt: new Date(),
        })
        .where(eq(timeEntryTable.id, local.id));
    return true;
}

async function applyTombstone(
    local: TimeEntryRow,
    event: GoogleEventResource
): Promise<void> {
    if (local.cancelledAt || local.isDeleted) {
        console.log(
            `[google-calendar] tombstone skipped for entry ${local.id} (already cancelled/deleted)`
        );
        return;
    }
    await db
        .update(timeEntryTable)
        .set({
            cancelledAt: new Date(),
            cancelledBySource: "google",
            googleEtag: event.etag,
            googleLastPulledAt: new Date(),
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
        })
        .where(eq(timeEntryTable.id, local.id));
}

async function applyFieldUpdate(
    local: TimeEntryRow,
    event: GoogleEventResource
): Promise<void> {
    const times = parseGooEventTimes(event, local.timezone);
    if (!times) {
        // Either the start/end is malformed or it's a shape we can't store
        // (multi-day all-day, cross-midnight timed). Mark the row as ERROR
        // with a user-facing message so the UI status pill reflects reality
        // instead of showing "Synced" on a drifted entry.
        console.warn(
            `[google-calendar] event ${event.id}: unrepresentable start/end (multi-day or cross-midnight) — marking error`
        );
        await db
            .update(timeEntryTable)
            .set({
                // Store the etag too so subsequent pulls of the same
                // unchanged event short-circuit via echo suppression and
                // don't re-write this row every cycle.
                googleEtag: event.etag,
                googleSyncStatus: GOOGLE_SYNC_STATUSES.ERROR,
                googleSyncError:
                    "Event spans multiple days; not supported in time manager",
                googleLastPulledAt: new Date(),
            })
            .where(eq(timeEntryTable.id, local.id));
        return;
    }
    // Optimistic lock: only apply if the row hasn't been edited locally
    // since we loaded it. Otherwise a concurrent app-side edit between our
    // load and this UPDATE would be silently clobbered. If the predicate
    // misses, the next webhook/poll cycle will re-evaluate from fresh state.
    await db
        .update(timeEntryTable)
        .set({
            title: event.summary ?? local.title,
            description: event.description ?? null,
            location: event.location ?? null,
            allDay: times.allDay,
            date: times.date,
            startTime: times.startTime,
            endTime: times.endTime,
            timezone: times.timezone,
            durationInHours: times.durationInHours,
            googleEtag: event.etag,
            googleLastPulledAt: new Date(),
            googleSyncStatus: GOOGLE_SYNC_STATUSES.SYNCED,
            googleSyncError: null,
        })
        .where(
            and(
                eq(timeEntryTable.id, local.id),
                local.updatedAt
                    ? eq(timeEntryTable.updatedAt, local.updatedAt)
                    : isNull(timeEntryTable.updatedAt)
            )
        );
}

/**
 * Apply ONE Google event to the local DB.
 *
 *   - Foreign events (no `gloo.source`) are skipped entirely.
 *   - Tombstones (status === "cancelled") trigger a soft-delete.
 *   - Echoes (our own writes coming back) are detected by version+etag match.
 *   - Otherwise we update shared fields only — never overwrite app-only fields
 *     like projectId, category, hourlyRate, color, notes, etc.
 *   - Drizzle's `$onUpdateFn` for `updatedAt` fires automatically; we never
 *     bump `googleVersion` here (only the push pipeline bumps it).
 */
async function applyPullEvent(
    event: GoogleEventResource,
    syncRow: SyncRow
): Promise<void> {
    if (!isOurEvent(event)) return;

    const local = await loadEntryByGoogleEventId(syncRow.userId, event.id);

    if (event.status === "cancelled") {
        if (!local) return;
        await applyTombstone(local, event);
        return;
    }

    if (!local) {
        // Re-pairing recovery path (e.g. after a 410): try to relink via
        // gloo.entryId from extendedProperties.
        await tryReParingByEntryId(event, syncRow);
        return;
    }

    const incomingVersion = parseInt(
        event.extendedProperties?.private?.["gloo.version"] ?? "0",
        10
    );
    const versionEcho =
        Number.isFinite(incomingVersion) &&
        incomingVersion <= (local.googleVersion ?? 0);
    const etagEcho = !!local.googleEtag && local.googleEtag === event.etag;
    if (versionEcho && etagEcho) {
        // Pure echo of our own write — no DB write needed. Skipping the
        // `googleLastPulledAt` bump here avoids one UPDATE per push round-trip
        // for actively-edited calendars.
        return;
    }

    const incomingUpdated = new Date(event.updated);
    if (
        local.updatedAt &&
        isFinite(incomingUpdated.getTime()) &&
        incomingUpdated.getTime() <= local.updatedAt.getTime()
    ) {
        return;
    }

    await applyFieldUpdate(local, event);
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

async function pageThroughEvents(
    userId: string,
    syncRow: SyncRow,
    syncToken: string | undefined
): Promise<{ nextSyncToken: string | undefined }> {
    let pageToken: string | undefined;
    let nextSyncToken: string | undefined;

    for (let page = 0; page < MAX_PAGES; page++) {
        const response: ListEventsResponse = await listEvents(
            userId,
            syncRow.calendarId,
            {
                // First page: pass syncToken (if any). Subsequent pages:
                // pageToken only — Google handles continuation through that.
                syncToken: page === 0 ? syncToken : undefined,
                pageToken,
                showDeleted: true,
                singleEvents: true,
                maxResults: PAGE_SIZE,
            }
        );

        for (const event of response.items) {
            try {
                await applyPullEvent(event, syncRow);
            } catch (err) {
                // Poison-pill protection: a single bad event must NOT abort
                // the page. Otherwise we never get to the final page's
                // `nextSyncToken` and pg-boss retries the same job
                // indefinitely against the same bad event.
                console.error(
                    `[google-calendar] pull event ${event.id} failed for user ${userId}:`,
                    err
                );
                Sentry.captureException(err, {
                    tags: {
                        area: "google-calendar-pull",
                        userId,
                        eventId: event.id,
                    },
                });
            }
        }

        if (!response.nextPageToken) {
            // Google guarantees nextSyncToken arrives ONLY on the final page.
            nextSyncToken = response.nextSyncToken;
            return { nextSyncToken };
        }
        pageToken = response.nextPageToken;
    }

    console.warn(
        `[google-calendar] pull for user ${userId} hit MAX_PAGES (${MAX_PAGES}); next webhook/poll will resume`
    );
    return { nextSyncToken };
}

// ---------------------------------------------------------------------------
// Job processor
// ---------------------------------------------------------------------------

// Mirror of MAX_WATCH_ERROR_COUNT in watch.ts. After this many consecutive
// pull failures we escalate the sync row to ERROR so the UI can surface it
// and the cron stops re-enqueuing.
const MAX_PULL_ERROR_COUNT = 5;

async function recordPullError(userId: string, err: unknown): Promise<void> {
    const message = err instanceof Error ? err.message : "Unknown error";
    // Atomic increment + escalate-to-error via SQL CASE. Same pattern as
    // recordWatchError so the two error counters behave consistently.
    await db
        .update(googleCalendarSyncTable)
        .set({
            lastError: message.slice(0, 500),
            errorCount: sql`${googleCalendarSyncTable.errorCount} + 1`,
            status: sql`CASE WHEN ${googleCalendarSyncTable.errorCount} + 1 >= ${MAX_PULL_ERROR_COUNT} THEN ${GOOGLE_CALENDAR_SYNC_STATUSES.ERROR} ELSE ${googleCalendarSyncTable.status} END`,
        })
        .where(eq(googleCalendarSyncTable.userId, userId));
}

async function finalizeSyncRow(
    syncRow: SyncRow,
    nextSyncToken: string | undefined,
    opts: { wasFullSync: boolean }
): Promise<void> {
    const now = new Date();
    const updates: Partial<typeof googleCalendarSyncTable.$inferInsert> = {
        lastError: null,
        errorCount: 0,
    };
    if (opts.wasFullSync) updates.lastFullSyncAt = now;
    else updates.lastIncrementalSyncAt = now;

    if (nextSyncToken) {
        updates.syncToken = nextSyncToken;
    } else {
        console.warn(
            `[google-calendar] pull for user ${syncRow.userId}: no nextSyncToken on final page — leaving existing token untouched`
        );
    }

    await db
        .update(googleCalendarSyncTable)
        .set(updates)
        .where(eq(googleCalendarSyncTable.userId, syncRow.userId));
}

export async function processGoogleCalendarPullJob(job: {
    id: string;
    data: GoogleCalendarPullJobData;
}): Promise<void> {
    const { userId } = job.data;

    if (!API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED) {
        console.log(
            `[google-calendar] pull skipped for user ${userId}: feature flag disabled`
        );
        return;
    }
    if (!userIsAllowlisted(userId)) {
        console.log(
            `[google-calendar] pull skipped for user ${userId}: not in allowlist`
        );
        return;
    }

    const syncRow = await loadSyncRow(userId);
    if (!syncRow) {
        console.log(
            `[google-calendar] pull skipped for user ${userId}: no sync row (disconnected?)`
        );
        return;
    }

    const startedFromFullSync = !syncRow.syncToken;

    try {
        const result = await pageThroughEvents(
            userId,
            syncRow,
            syncRow.syncToken ?? undefined
        );
        await finalizeSyncRow(syncRow, result.nextSyncToken, {
            wasFullSync: startedFromFullSync,
        });
    } catch (err) {
        if (err instanceof GoogleSyncTokenExpiredError) {
            console.warn(
                `[google-calendar] syncToken expired for user ${userId}; running full repair`
            );
            await clearSyncToken(userId);
            await markEntriesForReSync(userId);

            const fresh = await loadSyncRow(userId);
            if (!fresh) return;

            try {
                const recovery = await pageThroughEvents(
                    userId,
                    fresh,
                    undefined
                );
                await finalizeSyncRow(fresh, recovery.nextSyncToken, {
                    wasFullSync: true,
                });
            } catch (recoveryErr) {
                await recordPullError(userId, recoveryErr);
                throw recoveryErr;
            }
            return;
        }

        if (
            err instanceof GoogleCalendarTokenRevokedError ||
            err instanceof GoogleCalendarNotConnectedError
        ) {
            const message =
                err instanceof Error ? err.message : "Tokens missing/revoked";
            await db
                .update(googleCalendarSyncTable)
                .set({
                    status: GOOGLE_CALENDAR_SYNC_STATUSES.ERROR,
                    lastError: message.slice(0, 500),
                })
                .where(eq(googleCalendarSyncTable.userId, userId));
            console.log(
                `[google-calendar] pull for user ${userId}: tokens missing/revoked — marked error`
            );
            return;
        }

        await recordPullError(userId, err);
        throw err;
    }
}
