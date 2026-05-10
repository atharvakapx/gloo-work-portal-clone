import axios, { AxiosError } from "axios";
import type { AxiosRequestConfig, Method } from "axios";

import { withFreshAccessToken } from "../calendar";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type GoogleEventResource = {
    id: string;
    etag: string;
    status: "confirmed" | "tentative" | "cancelled";
    updated: string; // RFC3339
    summary?: string;
    description?: string;
    location?: string;
    start?: { date?: string; dateTime?: string; timeZone?: string };
    end?: { date?: string; dateTime?: string; timeZone?: string };
    extendedProperties?: {
        private?: Record<string, string>;
        shared?: Record<string, string>;
    };
    transparency?: "opaque" | "transparent";
    [key: string]: unknown;
};

export type GoogleEventInsertInput = {
    summary: string;
    description?: string;
    location?: string;
    start: { date?: string; dateTime?: string; timeZone?: string };
    end: { date?: string; dateTime?: string; timeZone?: string };
    extendedProperties?: { private?: Record<string, string> };
    transparency?: "opaque" | "transparent";
};

export type GoogleEventPatchInput = Partial<GoogleEventInsertInput>;

export type ListEventsParams = {
    syncToken?: string;
    pageToken?: string;
    showDeleted?: boolean; // default true
    singleEvents?: boolean; // default true
    maxResults?: number; // default 250
};

export type ListEventsResponse = {
    items: GoogleEventResource[];
    nextPageToken?: string;
    nextSyncToken?: string;
};

export type WatchChannelInput = {
    channelId: string;
    address: string;
    token: string;
    expirationMs?: number;
};

export type WatchChannelResponse = {
    id: string;
    resourceId: string;
    resourceUri: string;
    expiration: string;
};

export type CalendarMetadata = {
    id: string;
    summary?: string;
    timeZone?: string;
};

// ---------------------------------------------------------------------------
// Public errors
// ---------------------------------------------------------------------------

export class GoogleApiError extends Error {
    public readonly status: number;
    public readonly reason: string | undefined;
    public readonly cause?: unknown;

    constructor(
        status: number,
        reason: string | undefined,
        message: string,
        cause?: unknown
    ) {
        super(message);
        this.name = "GoogleApiError";
        this.status = status;
        this.reason = reason;
        this.cause = cause;
    }
}

export class GoogleEventConflictError extends GoogleApiError {
    constructor(reason: string | undefined, message: string, cause?: unknown) {
        super(412, reason, message, cause);
        this.name = "GoogleEventConflictError";
    }
}

export class GoogleEventNotFoundError extends GoogleApiError {
    constructor(reason: string | undefined, message: string, cause?: unknown) {
        super(404, reason, message, cause);
        this.name = "GoogleEventNotFoundError";
    }
}

export class GoogleSyncTokenExpiredError extends GoogleApiError {
    constructor(reason: string | undefined, message: string, cause?: unknown) {
        super(410, reason, message, cause);
        this.name = "GoogleSyncTokenExpiredError";
    }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const GOOGLE_API_BASE = "https://www.googleapis.com/calendar/v3";

const RATE_LIMIT_REASONS = new Set([
    "rateLimitExceeded",
    "userRateLimitExceeded",
    "quotaExceeded",
]);

const RATE_LIMIT_DOMAINS = new Set(["usageLimits"]);

const MAX_RETRIES = 5;
const MAX_BACKOFF_MS = 32_000;

type GoogleErrorEnvelope = {
    error?: {
        code?: number;
        message?: string;
        errors?: Array<{
            reason?: string;
            domain?: string;
            message?: string;
        }>;
    };
};

function extractErrorInfo(err: AxiosError): {
    status: number;
    reason: string | undefined;
    domain: string | undefined;
    message: string;
} {
    const status = err.response?.status ?? 0;
    const data = err.response?.data as GoogleErrorEnvelope | undefined;
    const firstError = data?.error?.errors?.[0];
    const reason = firstError?.reason;
    const domain = firstError?.domain;
    const message =
        data?.error?.message ??
        firstError?.message ??
        err.message ??
        "Google API error";
    return { status, reason, domain, message };
}

function isRateLimitError(err: AxiosError): boolean {
    const { status, reason, domain } = extractErrorInfo(err);
    if (status !== 403 && status !== 429) return false;
    if (reason && RATE_LIMIT_REASONS.has(reason)) return true;
    if (domain && RATE_LIMIT_DOMAINS.has(domain)) return true;
    // 429 without an envelope is still a rate-limit signal.
    return status === 429;
}

function computeBackoffMs(attempt: number): number {
    const base = Math.pow(2, attempt) * 1000;
    const jitter = Math.random() * 1000;
    return Math.min(base + jitter, MAX_BACKOFF_MS);
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Wraps a single HTTP call. On rate-limit responses (403/429 with rate-limit
 * reason / usageLimits domain), retries up to MAX_RETRIES times with
 * exponential backoff + jitter, capped at MAX_BACKOFF_MS. Other errors
 * propagate immediately. After exhausting retries, the last AxiosError is
 * re-thrown so the caller can map it via `mapAxiosError`.
 */
async function withRetryOnRateLimit<T>(fn: () => Promise<T>): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            return await fn();
        } catch (err) {
            lastErr = err;
            if (!(err instanceof AxiosError)) throw err;
            if (!isRateLimitError(err)) throw err;
            if (attempt === MAX_RETRIES) break;
            await sleep(computeBackoffMs(attempt));
        }
    }
    throw lastErr;
}

function mapAxiosError(err: unknown, opts?: { listEndpoint?: boolean }): never {
    if (!(err instanceof AxiosError)) {
        throw err;
    }
    const { status, reason, message } = extractErrorInfo(err);

    if (status === 412) {
        throw new GoogleEventConflictError(reason, message, err);
    }
    if (status === 404) {
        throw new GoogleEventNotFoundError(reason, message, err);
    }
    if (status === 410 && opts?.listEndpoint) {
        throw new GoogleSyncTokenExpiredError(reason, message, err);
    }
    throw new GoogleApiError(status, reason, message, err);
}

type RequestOptions = {
    method: Method;
    path: string;
    accessToken: string;
    query?: Record<string, string | number | boolean | undefined>;
    body?: unknown;
    headers?: Record<string, string>;
    listEndpoint?: boolean;
};

async function request<T>(opts: RequestOptions): Promise<T> {
    const { method, path, accessToken, query, body, headers, listEndpoint } =
        opts;

    const params: Record<string, string | number | boolean> = {};
    if (query) {
        for (const [k, v] of Object.entries(query)) {
            if (v !== undefined) params[k] = v;
        }
    }

    const config: AxiosRequestConfig = {
        method,
        url: `${GOOGLE_API_BASE}${path}`,
        params,
        data: body,
        headers: {
            Authorization: `Bearer ${accessToken}`,
            ...(body !== undefined
                ? { "Content-Type": "application/json" }
                : {}),
            ...(headers ?? {}),
        },
    };

    try {
        const res = await withRetryOnRateLimit(() => axios.request<T>(config));
        return res.data;
    } catch (err) {
        mapAxiosError(err, { listEndpoint });
    }
}

function encodeId(id: string): string {
    return encodeURIComponent(id);
}

// ---------------------------------------------------------------------------
// Public methods
// ---------------------------------------------------------------------------

export async function getCalendarMetadata(
    userId: string,
    calendarId: string
): Promise<CalendarMetadata> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        const data = await request<{
            id: string;
            summary?: string;
            timeZone?: string;
        }>({
            method: "GET",
            path: `/calendars/${encodeId(calendarId)}`,
            accessToken,
        });
        return { id: data.id, summary: data.summary, timeZone: data.timeZone };
    });
}

export async function insertEvent(
    userId: string,
    calendarId: string,
    input: GoogleEventInsertInput
): Promise<GoogleEventResource> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        return request<GoogleEventResource>({
            method: "POST",
            path: `/calendars/${encodeId(calendarId)}/events`,
            accessToken,
            body: input,
        });
    });
}

export async function patchEvent(
    userId: string,
    calendarId: string,
    eventId: string,
    input: GoogleEventPatchInput,
    ifMatchEtag?: string
): Promise<GoogleEventResource> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        const headers: Record<string, string> = {};
        if (ifMatchEtag) headers["If-Match"] = ifMatchEtag;
        return request<GoogleEventResource>({
            method: "PATCH",
            path: `/calendars/${encodeId(calendarId)}/events/${encodeId(eventId)}`,
            accessToken,
            body: input,
            headers,
        });
    });
}

export async function getEvent(
    userId: string,
    calendarId: string,
    eventId: string
): Promise<GoogleEventResource> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        return request<GoogleEventResource>({
            method: "GET",
            path: `/calendars/${encodeId(calendarId)}/events/${encodeId(eventId)}`,
            accessToken,
        });
    });
}

export async function deleteEvent(
    userId: string,
    calendarId: string,
    eventId: string,
    ifMatchEtag?: string
): Promise<void> {
    await withFreshAccessToken(userId, async ({ accessToken }) => {
        const headers: Record<string, string> = {};
        if (ifMatchEtag) headers["If-Match"] = ifMatchEtag;
        await request<void>({
            method: "DELETE",
            path: `/calendars/${encodeId(calendarId)}/events/${encodeId(eventId)}`,
            accessToken,
            headers,
        });
    });
}

export async function listEvents(
    userId: string,
    calendarId: string,
    params: ListEventsParams
): Promise<ListEventsResponse> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        const showDeleted = params.showDeleted ?? true;
        const singleEvents = params.singleEvents ?? true;
        const maxResults = params.maxResults ?? 250;

        // When using a syncToken, do NOT include timeMin/timeMax/q/updatedMin
        // (Google rejects with 400). The ListEventsParams type already
        // prevents these from being passed in, so we just relay the safe set.
        const query: Record<string, string | number | boolean | undefined> = {
            showDeleted,
            singleEvents,
            maxResults,
            syncToken: params.syncToken,
            pageToken: params.pageToken,
        };

        const data = await request<{
            items?: GoogleEventResource[];
            nextPageToken?: string;
            nextSyncToken?: string;
        }>({
            method: "GET",
            path: `/calendars/${encodeId(calendarId)}/events`,
            accessToken,
            query,
            listEndpoint: true,
        });

        return {
            items: data.items ?? [],
            nextPageToken: data.nextPageToken,
            nextSyncToken: data.nextSyncToken,
        };
    });
}

export async function watchEvents(
    userId: string,
    calendarId: string,
    input: WatchChannelInput
): Promise<WatchChannelResponse> {
    return withFreshAccessToken(userId, async ({ accessToken }) => {
        const expirationMs =
            input.expirationMs ?? Date.now() + 7 * 24 * 60 * 60 * 1000;

        const body = {
            id: input.channelId,
            type: "web_hook",
            address: input.address,
            token: input.token,
            expiration: String(expirationMs),
        };

        const data = await request<{
            id: string;
            resourceId: string;
            resourceUri: string;
            expiration: string;
        }>({
            method: "POST",
            path: `/calendars/${encodeId(calendarId)}/events/watch`,
            accessToken,
            body,
        });

        return {
            id: data.id,
            resourceId: data.resourceId,
            resourceUri: data.resourceUri,
            expiration: data.expiration,
        };
    });
}

export async function stopChannel(
    userId: string,
    channelId: string,
    resourceId: string
): Promise<void> {
    await withFreshAccessToken(userId, async ({ accessToken }) => {
        try {
            await request<void>({
                method: "POST",
                path: `/channels/stop`,
                accessToken,
                body: { id: channelId, resourceId },
            });
        } catch (err) {
            // 404 is benign — Google has already torn down the channel.
            if (err instanceof GoogleApiError && err.status === 404) {
                return;
            }
            throw err;
        }
    });
}
