import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type CalendarBusyTime = {
    start: string;
    end: string;
};

export type ConnectGoogleCalendarApiResponse = ApiResponseSuccess<{
    connected: boolean;
}>;
