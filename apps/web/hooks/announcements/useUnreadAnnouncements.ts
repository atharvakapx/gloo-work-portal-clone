import { apiInstance } from "@/lib/api";
import type { GetUnreadAnnouncementsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getUnreadAnnouncements() {
    const response = await apiInstance.get("/announcements/unread");
    const data = response.data as GetUnreadAnnouncementsApiResponse;

    if (!data.success) {
        throw new Error(data.message);
    }

    return data.result.items;
}

export function useUnreadAnnouncements({
    enabled = true,
}: { enabled?: boolean } = {}) {
    return useQuery({
        queryKey: ["unread-announcements"],
        queryFn: getUnreadAnnouncements,
        staleTime: 0,
        refetchOnWindowFocus: true,
        refetchInterval: 60_000,
        retry: false,
        enabled,
    });
}
