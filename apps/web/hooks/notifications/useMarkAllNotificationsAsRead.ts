import { apiInstance } from "@/lib/api";
import type { MarkAllNotificationsAsReadApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

// Mark all notifications as read
export async function markAllNotificationsAsRead(userId: string) {
    const url = `/users/${userId}/notifications/read-all`;

    const response = await apiInstance.patch(url);

    return response.data as MarkAllNotificationsAsReadApiResponse;
}

// Hook to mark all notifications as read
export function useMarkAllNotificationsAsRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => markAllNotificationsAsRead(userId),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["user-notifications"],
            });
        },
    });
}
