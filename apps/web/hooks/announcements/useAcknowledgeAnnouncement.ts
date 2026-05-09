import { apiInstance } from "@/lib/api";
import type { AcknowledgeAnnouncementApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const acknowledgeAnnouncement = async (id: string) => {
    const response = await apiInstance.post(`/announcements/${id}/acknowledge`);
    const data = response.data as AcknowledgeAnnouncementApiResponse;

    if (!data.success) {
        throw new Error(data.message);
    }

    return data;
};

export const useAcknowledgeAnnouncement = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: acknowledgeAnnouncement,
        mutationKey: ["announcements", { type: "acknowledge" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["announcements"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["unread-announcements"],
            });
        },
    });
};
