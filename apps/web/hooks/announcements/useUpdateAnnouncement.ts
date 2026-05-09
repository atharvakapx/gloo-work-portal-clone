import { apiInstance } from "@/lib/api";
import type { UpdateAnnouncementApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateAnnouncementSchema } from "@gloo-work-portal/validators/announcement";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateAnnouncementSchema & { id: string };

export const updateAnnouncement = async (data: Data) => {
    const { id, ...rest } = data;
    const response = await apiInstance.patch(`/announcements/${id}`, rest);
    const result = response.data as UpdateAnnouncementApiResponse;

    if (!result.success) {
        throw new Error(result.message);
    }

    return result;
};

export const useUpdateAnnouncement = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateAnnouncement,
        mutationKey: ["announcements", { type: "update" }],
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
