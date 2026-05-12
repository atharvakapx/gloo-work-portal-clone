import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type CalendarBusyTime = {
    start: string;
    end: string;
};

export type ConnectGoogleCalendarApiResponse = ApiResponseSuccess<{
    connected: boolean;
}>;

export type DisconnectGoogleCalendarApiResponse = ApiResponseSuccess<{
    disconnected: boolean;
}>;

export type GoogleCalendarSyncStatusValue =
    | "active"
    | "paused"
    | "error"
    | "disconnected";

export type GoogleCalendarStatus = {
    syncEnabled: boolean;
    connected: boolean;
    email: string | null;
    connectedAt: Date | null;
    scope: string | null;
    scopeNeedsUpgrade: boolean;
    status: GoogleCalendarSyncStatusValue | null;
    lastSyncedAt: Date | null;
    lastError: string | null;
};

export type GetGoogleCalendarStatusApiResponse =
    ApiResponseSuccess<GoogleCalendarStatus>;
