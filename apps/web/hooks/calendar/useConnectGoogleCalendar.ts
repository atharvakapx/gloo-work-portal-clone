import { apiInstance } from "@/lib/api";
import { type ConnectCalendarSchema } from "@gloo-work-portal/validators/calendar";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = ConnectCalendarSchema;

export async function connectGoogleCalendar(data: Data) {
    const response = await apiInstance.post("/calendar/google", data);

    return response.data as unknown;
}

export function useConnectGoogleCalendar() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => connectGoogleCalendar(data),
        mutationKey: ["calendar", { type: "connect-google" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["calendar"] });
        },
    });
}
