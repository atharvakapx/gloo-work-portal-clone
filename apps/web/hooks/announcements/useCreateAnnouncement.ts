import { apiInstance } from "@/lib/api";
import type { CreateAnnouncementApiResponse } from "@gloo-work-portal/api-types";
import type { CreateAnnouncementSchema } from "@gloo-work-portal/validators/announcement";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const createAnnouncement = async (data: CreateAnnouncementSchema) => {
    const response = await apiInstance.post("/announcements", data);
    const result = response.data as CreateAnnouncementApiResponse;

    if (!result.success) {
        throw new Error(result.message);
    }

    return result;
};

export const useCreateAnnouncement = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createAnnouncement,
        mutationKey: ["announcements", { type: "create" }],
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
