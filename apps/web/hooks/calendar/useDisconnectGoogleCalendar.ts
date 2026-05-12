import { apiInstance } from "@/lib/api";
import type { DisconnectGoogleCalendarApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export async function disconnectGoogleCalendar() {
    const response = await apiInstance.delete("/calendar/google");

    const responseData = response.data as DisconnectGoogleCalendarApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useDisconnectGoogleCalendar() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => disconnectGoogleCalendar(),
        mutationKey: ["calendar", { type: "disconnect-google" }],
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["users"] }),
                queryClient.invalidateQueries({
                    queryKey: ["google-calendar-status"],
                }),
                queryClient.invalidateQueries({ queryKey: ["calendar"] }),
                queryClient.invalidateQueries({ queryKey: ["time-entries"] }),
            ]);
        },
    });
}
