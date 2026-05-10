import type { CalendarBusyTime } from "@gloo-work-portal/api-types";
import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { decryptKey, encryptKey } from "@gloo-work-portal/utils/encryption";
import type { ConnectCalendarSchema } from "@gloo-work-portal/validators/calendar";
import * as Sentry from "@sentry/node";
import axios, { AxiosError } from "axios";
import { eq } from "drizzle-orm";

export class GoogleCalendarNotConnectedError extends Error {
    constructor() {
        super("User has no Google Calendar tokens connected");
        this.name = "GoogleCalendarNotConnectedError";
    }
}

export class GoogleCalendarTokenRevokedError extends Error {
    constructor() {
        super("User's Google Calendar tokens were revoked or are invalid");
        this.name = "GoogleCalendarTokenRevokedError";
    }
}

type WithFreshTokenContext = { accessToken: string };

function tryDecodeIdTokenEmail(idToken: string | undefined): string | null {
    if (!idToken || typeof idToken !== "string") return null;
    try {
        const parts = idToken.split(".");
        if (parts.length < 2) return null;
        const payloadSegment = parts[1];
        if (!payloadSegment) return null;
        // base64url -> base64
        const base64 = payloadSegment
            .replace(/-/g, "+")
            .replace(/_/g, "/")
            .padEnd(
                payloadSegment.length + ((4 - (payloadSegment.length % 4)) % 4),
                "="
            );
        const json = Buffer.from(base64, "base64").toString("utf8");
        const payload = JSON.parse(json) as { email?: unknown };
        if (typeof payload.email === "string" && payload.email.length > 0) {
            return payload.email;
        }
        return null;
    } catch {
        return null;
    }
}

export async function connectGoogleCalendar(
    data: ConnectCalendarSchema & { userId: string }
) {
    const params = new URLSearchParams({
        code: data.code,
        client_id: API_ENV.GOOGLE_CLIENT_ID,
        client_secret: API_ENV.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${API_ENV.WEBAPP_URL}/dashboard/connect-calendar/google`,
        grant_type: "authorization_code",
    });

    const response = await axios.post(
        "https://oauth2.googleapis.com/token",
        params,
        {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
        }
    );

    const { access_token, refresh_token } = response.data;

    if (!access_token || !refresh_token) {
        throw new Error("Access token or Refresh token not found!");
    }

    const encryptedAccessToken = encryptKey(access_token);
    const encryptedRefreshToken = encryptKey(refresh_token);

    await db
        .update(users)
        .set({
            googleAccessToken: encryptedAccessToken,
            googleRefreshToken: encryptedRefreshToken,
            googleScope: response.data.scope ?? null,
            googleConnectedAt: new Date(),
            googleEmail: tryDecodeIdTokenEmail(response.data.id_token),
        })
        .where(eq(users.id, data.userId));

    // Start the Google Calendar watch channel (and seed an initial pull) so
    // bidirectional sync begins immediately. Gated behind the feature flag so
    // we don't hit Google's webhook endpoint until the rollout is ready.
    // Failures here are intentionally swallowed — the connect flow itself
    // still succeeded; sync will recover on the next renewal cron pass.
    // The dynamic import side-steps a static circular dependency between this
    // file and `./google-calendar/watch` (which imports the error classes
    // declared above).
    if (API_ENV.GOOGLE_CALENDAR_SYNC_ENABLED) {
        try {
            const watchMod = await import("./google-calendar/watch");
            const result = await watchMod.startGoogleCalendarWatch(data.userId);
            if (!result.ok) {
                // An auth-error here means the access token Google JUST gave
                // us doesn't work. That's an emergency, not a routine failure.
                console.warn(
                    `[google-calendar] startGoogleCalendarWatch failed for user ${data.userId} after connect: ${result.reason} — ${result.message}`
                );
                Sentry.captureMessage(
                    "google-calendar startGoogleCalendarWatch failed after fresh connect",
                    {
                        level: "error",
                        tags: {
                            userId: data.userId,
                            reason: result.reason,
                        },
                        extra: { message: result.message },
                    }
                );
            }
        } catch (err) {
            console.error(
                `[google-calendar] startGoogleCalendarWatch threw for user ${data.userId} after connect:`,
                err
            );
            Sentry.captureException(err, {
                tags: {
                    area: "google-calendar",
                    op: "startWatchAfterConnect",
                    userId: data.userId,
                },
            });
        }
    }

    return response.data as unknown;
}

const makeFreeBusyRequest = async (token: string, email: string) => {
    return axios.post(
        "https://www.googleapis.com/calendar/v3/freeBusy",
        {
            timeMin: new Date().toISOString(),
            timeMax: new Date(
                Date.now() + 7 * 24 * 60 * 60 * 1000
            ).toISOString(), // next 7 days
            items: [{ id: email }],
        },
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );
};

async function clearGoogleCalendarTokens(userId: string) {
    // Only update if tokens exist (DB optimization)
    const [user] = await db
        .select({
            googleAccessToken: users.googleAccessToken,
            googleRefreshToken: users.googleRefreshToken,
        })
        .from(users)
        .where(eq(users.id, userId));

    // If tokens are already null/missing, don't update (optimization)
    if (!user || (!user.googleAccessToken && !user.googleRefreshToken)) {
        return;
    }

    // Clear tokens from DB
    await db
        .update(users)
        .set({
            googleAccessToken: null,
            googleRefreshToken: null,
        })
        .where(eq(users.id, userId));
}

function isAxios401(err: unknown): boolean {
    return err instanceof AxiosError && err.response?.status === 401;
}

function isAxios401or400(err: unknown): boolean {
    return (
        err instanceof AxiosError &&
        (err.response?.status === 401 || err.response?.status === 400)
    );
}

/**
 * Provides a fresh Google access token to the callback. If the callback throws
 * a 401 (AxiosError), this helper refreshes the access token via Google's OAuth
 * token endpoint, persists the new token, and retries the callback once.
 *
 * - Throws GoogleCalendarNotConnectedError if the user has no tokens.
 * - Throws GoogleCalendarTokenRevokedError if the refresh fails with 401/400
 *   or if the retried callback still throws 401. In both cases the user's
 *   tokens are cleared.
 * - Any other error from `fn` propagates unchanged.
 */
export async function withFreshAccessToken<T>(
    userId: string,
    fn: (ctx: WithFreshTokenContext) => Promise<T>
): Promise<T> {
    const [user] = await db
        .select({
            googleAccessToken: users.googleAccessToken,
            googleRefreshToken: users.googleRefreshToken,
        })
        .from(users)
        .where(eq(users.id, userId));

    if (!user || !user.googleAccessToken || !user.googleRefreshToken) {
        throw new GoogleCalendarNotConnectedError();
    }

    const accessToken = decryptKey(user.googleAccessToken);
    const refreshToken = decryptKey(user.googleRefreshToken);

    try {
        return await fn({ accessToken });
    } catch (err) {
        if (!isAxios401(err)) {
            // Non-401 errors propagate unchanged.
            throw err;
        }

        // Attempt refresh.
        let newAccessToken: string;
        let rotatedRefreshToken: string | undefined;
        try {
            const tokenResponse = await axios.post(
                "https://oauth2.googleapis.com/token",
                new URLSearchParams({
                    client_id: API_ENV.GOOGLE_CLIENT_ID,
                    client_secret: API_ENV.GOOGLE_CLIENT_SECRET,
                    refresh_token: refreshToken,
                    grant_type: "refresh_token",
                })
            );
            newAccessToken = tokenResponse.data.access_token;
            // Google occasionally rotates the refresh token in the response;
            // when that happens we MUST persist the new one or the old token
            // becomes a permanent silent lockout on the next 401.
            const maybeRotated = tokenResponse.data.refresh_token;
            if (typeof maybeRotated === "string" && maybeRotated.length > 0) {
                rotatedRefreshToken = maybeRotated;
            }
            if (!newAccessToken) {
                await clearGoogleCalendarTokens(userId);
                throw new GoogleCalendarTokenRevokedError();
            }
        } catch (refreshErr) {
            if (refreshErr instanceof GoogleCalendarTokenRevokedError) {
                throw refreshErr;
            }
            if (isAxios401or400(refreshErr)) {
                await clearGoogleCalendarTokens(userId);
                throw new GoogleCalendarTokenRevokedError();
            }
            // Some other failure (network, 5xx, etc.) — propagate.
            throw refreshErr;
        }

        // Persist new access token (and rotated refresh token if Google sent one).
        await db
            .update(users)
            .set({
                googleAccessToken: encryptKey(newAccessToken),
                ...(rotatedRefreshToken
                    ? { googleRefreshToken: encryptKey(rotatedRefreshToken) }
                    : {}),
            })
            .where(eq(users.id, userId));

        // Retry callback once with the fresh token.
        try {
            return await fn({ accessToken: newAccessToken });
        } catch (retryErr) {
            if (isAxios401(retryErr)) {
                await clearGoogleCalendarTokens(userId);
                throw new GoogleCalendarTokenRevokedError();
            }
            throw retryErr;
        }
    }
}

export async function getBusyTimeFromGoogleCalendar(
    userId: string
): Promise<CalendarBusyTime[]> {
    try {
        return await withFreshAccessToken(userId, async ({ accessToken }) => {
            // Use "primary" instead of the user's app email: the connected
            // Google account's email may differ from users.email, and the
            // narrower OAuth scopes we now request don't grant access to
            // arbitrary calendar ids — only the user's primary, accessed via
            // the "primary" alias.
            const res = await makeFreeBusyRequest(accessToken, "primary");

            // Google echoes results keyed by whatever id we sent. To be
            // resilient against any future redirection (e.g. Google resolving
            // "primary" → email in the response), merge busy arrays across
            // every calendar key returned.
            const calendars = (res.data?.calendars ?? {}) as Record<
                string,
                { busy?: CalendarBusyTime[] }
            >;
            const merged: CalendarBusyTime[] = [];
            for (const cal of Object.values(calendars)) {
                if (Array.isArray(cal.busy)) merged.push(...cal.busy);
            }
            return merged;
        });
    } catch (err) {
        if (
            err instanceof GoogleCalendarNotConnectedError ||
            err instanceof GoogleCalendarTokenRevokedError
        ) {
            return [];
        }
        // We still return [] so the time-manager page doesn't blow up, but
        // a network/5xx/decryption failure here means the busy-slot overlay
        // shows "free" everywhere and the user double-books real meetings.
        // Surface to Sentry so we can see this when it happens.
        console.error("getBusyTimeFromGoogleCalendar failed:", err);
        Sentry.captureException(err, {
            tags: { area: "google-calendar", op: "getBusyTime", userId },
        });
        return [];
    }
}
