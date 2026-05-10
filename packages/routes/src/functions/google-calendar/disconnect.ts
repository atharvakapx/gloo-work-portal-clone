import { GOOGLE_SYNC_STATUSES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    googleCalendarSyncTable,
    timeEntryTable,
    users,
} from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { and, eq, isNotNull } from "drizzle-orm";

import { scopeNeedsUpgrade } from "./scope";
import { stopGoogleCalendarWatch } from "./watch";

export type DisconnectGoogleCalendarResult = {
    disconnected: boolean;
};

/**
 * Disconnect a user's Google Calendar integration.
 *
 * Steps (in order):
 *   1. Best-effort stop the watch channel (already swallows errors internally).
 *   2. Clear the user's Google tokens and connection metadata.
 *   3. Mark every previously-synced time entry as `stale` so the UI can
 *      indicate they're no longer mirrored to Google.
 *
 * IMPORTANT: We intentionally do NOT delete the events from Google Calendar.
 * Bulk-deleting on disconnect would be too destructive — the user's events
 * remain on their calendar, and they can re-connect to resume sync.
 */
export async function disconnectGoogleCalendar(
    userId: string
): Promise<DisconnectGoogleCalendarResult> {
    // ORDER MATTERS — DO NOT parallelise.
    // stopGoogleCalendarWatch reads the user's tokens via withFreshAccessToken
    // to talk to Google. If we ran this in parallel with the UPDATE that nulls
    // the tokens, the stop call would race-fail and Google would keep firing
    // webhooks for up to 7 days. Stop the channel first, THEN clear tokens.
    await stopGoogleCalendarWatch(userId);

    await db
        .update(users)
        .set({
            googleAccessToken: null,
            googleRefreshToken: null,
            googleScope: null,
            googleConnectedAt: null,
            googleEmail: null,
        })
        .where(eq(users.id, userId));

    await db
        .update(timeEntryTable)
        .set({ googleSyncStatus: GOOGLE_SYNC_STATUSES.STALE })
        .where(
            and(
                eq(timeEntryTable.userId, userId),
                isNotNull(timeEntryTable.googleEventId)
            )
        );

    return { disconnected: true };
}

export type GoogleCalendarStatus = {
    syncEnabled: boolean;
    connected: boolean;
    email: string | null;
    connectedAt: Date | null;
    scope: string | null;
    scopeNeedsUpgrade: boolean;
    status: "active" | "paused" | "error" | "disconnected" | null;
    lastSyncedAt: Date | null;
    lastError: string | null;
};

// Use the shared `scopeNeedsUpgrade` helper from ./scope so this and the
// SQL-computed `googleScopeNeedsUpgrade` in user.ts can never disagree.

/**
 * Returns the current Google Calendar connection + sync state for a user.
 * Issues a single LEFT JOIN against users + googleCalendarSyncTable.
 */
export async function getGoogleCalendarStatus(
    userId: string
): Promise<GoogleCalendarStatus> {
    const [row] = await db
        .select({
            googleAccessToken: users.googleAccessToken,
            googleRefreshToken: users.googleRefreshToken,
            googleScope: users.googleScope,
            googleEmail: users.googleEmail,
            googleConnectedAt: users.googleConnectedAt,
            syncStatus: googleCalendarSyncTable.status,
            lastIncrementalSyncAt:
                googleCalendarSyncTable.lastIncrementalSyncAt,
            lastFullSyncAt: googleCalendarSyncTable.lastFullSyncAt,
            lastError: googleCalendarSyncTable.lastError,
        })
        .from(users)
        .leftJoin(
            googleCalendarSyncTable,
            eq(googleCalendarSyncTable.userId, users.id)
        )
        .where(eq(users.id, userId));

    const connected = Boolean(
        row?.googleAccessToken && row?.googleRefreshToken
    );
    const scope = row?.googleScope ?? null;

    return {
        syncEnabled: API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED,
        connected,
        email: row?.googleEmail ?? null,
        connectedAt: row?.googleConnectedAt ?? null,
        scope,
        scopeNeedsUpgrade: scopeNeedsUpgrade(connected, scope),
        status: row?.syncStatus ?? null,
        lastSyncedAt: row?.lastIncrementalSyncAt ?? row?.lastFullSyncAt ?? null,
        lastError: row?.lastError ?? null,
    };
}
