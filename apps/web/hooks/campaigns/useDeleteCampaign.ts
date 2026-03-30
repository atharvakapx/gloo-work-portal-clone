import { apiInstance } from "@/lib/api";
import type { DeleteCampaignApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteCampaign = async (id: string) => {
    const response = await apiInstance.delete(`/campaigns/${id}`);

    return response.data as DeleteCampaignApiResponse;
};

export const useDeleteCampaign = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteCampaign(id),
        mutationKey: ["campaigns", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
        },
    });
};
