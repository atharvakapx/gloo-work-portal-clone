import { apiInstance } from "@/lib/api";
import type { MarkNotificationAsReadApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = {
    userId: string;
    notificationId: string;
};

// Mark a notification as read
export async function markNotificationAsRead(data: Data) {
    const url = `/users/${data.userId}/notifications/${data.notificationId}/read`;

    const response = await apiInstance.patch(url);

    return response.data as MarkNotificationAsReadApiResponse;
}

export function useMarkNotificationAsRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => markNotificationAsRead(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: ["user-notifications", variables.userId],
            });
        },
    });
}
