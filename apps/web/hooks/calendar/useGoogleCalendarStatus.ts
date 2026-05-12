import { apiInstance } from "@/lib/api";
import type { GetGoogleCalendarStatusApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getGoogleCalendarStatus() {
    const response = await apiInstance.get("/calendar/google/status");

    const responseData = response.data as GetGoogleCalendarStatusApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useGoogleCalendarStatus(enabled = true) {
    return useQuery({
        queryKey: ["google-calendar-status"],
        queryFn: () => getGoogleCalendarStatus(),
        enabled,
        refetchInterval: 30_000,
        refetchOnWindowFocus: true,
    });
}
