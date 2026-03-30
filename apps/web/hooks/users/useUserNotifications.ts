import { apiInstance } from "@/lib/api";
import type { GetUserNotificationsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getUserNotifications(userId: string) {
    const url = `/users/${userId}/notifications`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetUserNotificationsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserNotifications(userId: string) {
    return useQuery({
        queryKey: ["user-notifications", userId],
        queryFn: () => getUserNotifications(userId),
        enabled: !!userId,
        refetchInterval: 30000, // Refetch every 30 seconds
    });
}
