import { apiInstance } from "@/lib/api";
import type { DeleteAnnouncementApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteAnnouncement = async (id: string) => {
    const response = await apiInstance.delete(`/announcements/${id}`);
    const data = response.data as DeleteAnnouncementApiResponse;

    if (!data.success) {
        throw new Error(data.message);
    }

    return data;
};

export const useDeleteAnnouncement = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteAnnouncement,
        mutationKey: ["announcements", { type: "delete" }],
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
