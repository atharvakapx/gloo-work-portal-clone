import { apiInstance } from "@/lib/api";
import type { GetAnnouncementByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getAnnouncement(announcementId: string) {
    const response = await apiInstance.get(`/announcements/${announcementId}`);
    const data = response.data as GetAnnouncementByIdApiResponse;

    if (!data.success) {
        throw new Error(data.message);
    }

    return data.result;
}

export function useAnnouncementById(announcementId: string) {
    return useQuery({
        queryKey: ["announcements", { announcementId }],
        queryFn: () => getAnnouncement(announcementId),
        enabled: !!announcementId,
    });
}
