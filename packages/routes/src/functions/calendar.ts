import type { CalendarBusyTime } from "@gloo-work-portal/api-types";
import { db } from "@gloo-work-portal/db";
import { users } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { decryptKey, encryptKey } from "@gloo-work-portal/utils/encryption";
import type { ConnectCalendarSchema } from "@gloo-work-portal/validators/calendar";
import axios, { AxiosError } from "axios";
import { eq } from "drizzle-orm";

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
        })
        .where(eq(users.id, data.userId));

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

export async function getBusyTimeFromGoogleCalendar(userId: string) {
    // Fetch user tokens from DB
    const [user] = await db
        .select({
            googleAccessToken: users.googleAccessToken,
            googleRefreshToken: users.googleRefreshToken,
            email: users.email,
        })
        .from(users)
        .where(eq(users.id, userId));

    // If tokens missing, just return empty array
    if (!user || !user.googleAccessToken || !user.googleRefreshToken) {
        return [];
    }

    let accessToken = decryptKey(user.googleAccessToken);
    const refreshToken = decryptKey(user.googleRefreshToken);

    try {
        // Try with current access token
        const res = await makeFreeBusyRequest(accessToken, user.email);
        return (
            (res.data.calendars[user.email]?.busy as CalendarBusyTime[]) || []
        );
    } catch (err) {
        // Check if error is due to invalid/revoked tokens (401 or 400)
        const isTokenError =
            err instanceof AxiosError &&
            (err.response?.status === 401 || err.response?.status === 400);

        // If token expired or invalid, try refresh
        if (isTokenError && err.response?.status === 401) {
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

                accessToken = tokenResponse.data.access_token;

                // Save new access token to DB
                await db
                    .update(users)
                    .set({ googleAccessToken: encryptKey(accessToken) })
                    .where(eq(users.id, userId));

                // Retry original request
                const res = await makeFreeBusyRequest(accessToken, user.email);
                return (
                    (res.data.calendars[user.email]
                        ?.busy as CalendarBusyTime[]) || []
                );
            } catch (refreshErr: unknown) {
                console.error(
                    "Google Calendar token refresh failed:",
                    refreshErr
                );

                // If refresh also fails with 401/400, tokens are invalid
                const isRefreshTokenError =
                    refreshErr instanceof AxiosError &&
                    (refreshErr.response?.status === 401 ||
                        refreshErr.response?.status === 400);

                if (isRefreshTokenError) {
                    await clearGoogleCalendarTokens(userId);
                }

                return [];
            }
        }

        // If initial request failed with 401/400, tokens are invalid
        if (isTokenError) {
            await clearGoogleCalendarTokens(userId);
        }

        // Any other error → return empty array
        return [];
    }
}
