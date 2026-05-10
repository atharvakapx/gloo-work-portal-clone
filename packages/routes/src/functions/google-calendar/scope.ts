import { API_ENV } from "@gloo-work-portal/env/api";

/**
 * OAuth scope helpers + per-user gating. Single source of truth so the push
 * pipeline, the /status endpoint, and the SQL-computed user payload all
 * agree on what counts as a usable Google Calendar grant.
 *
 * We intentionally accept ONLY `calendar.events.owned` as a write scope —
 * that's what `connect-google-calendar.tsx` requests. The bare `calendar`
 * and `calendar.events` are broader and would only appear if a user granted
 * them outside our flow; we don't silently treat them as equivalent.
 *
 * `calendar.freebusy` is required to render the busy-slot overlay via
 * `/freeBusy`. Without it the overlay 403s but push/pull still work.
 */

export const WRITE_SCOPE_URL =
    "https://www.googleapis.com/auth/calendar.events.owned";
export const FREEBUSY_SCOPE_URL =
    "https://www.googleapis.com/auth/calendar.freebusy";

export function hasWriteScope(scope: string | null | undefined): boolean {
    if (!scope) return false;
    return scope.includes(WRITE_SCOPE_URL);
}

export function hasFreebusyScope(scope: string | null | undefined): boolean {
    if (!scope) return false;
    return scope.includes(FREEBUSY_SCOPE_URL);
}

/**
 * The user must reconnect when:
 *   - they're connected but we don't know their granted scope, or
 *   - they're missing either the write scope or the freebusy scope.
 */
export function scopeNeedsUpgrade(
    connected: boolean,
    scope: string | null | undefined
): boolean {
    if (!connected) return false;
    if (!scope) return true;
    return !hasWriteScope(scope) || !hasFreebusyScope(scope);
}

// Parse the comma-separated allowlist once at module load instead of on every
// push/pull job invocation.
const ALLOWED_USER_IDS: ReadonlySet<string> = (() => {
    const raw = API_ENV.GOOGLE_CALENDAR_SYNC_ALLOWED_USER_IDS;
    if (!raw || raw.trim() === "") return new Set();
    return new Set(
        raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
    );
})();

/**
 * Internal-canary gate. Empty / unset env means "allow everyone".
 */
export function userIsAllowlisted(userId: string): boolean {
    if (ALLOWED_USER_IDS.size === 0) return true;
    return ALLOWED_USER_IDS.has(userId);
}
