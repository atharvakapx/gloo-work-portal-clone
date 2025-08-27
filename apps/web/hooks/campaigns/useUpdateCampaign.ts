import { apiInstance } from "@/lib/api";
import type { UpdateCampaignApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateCampaignSchema } from "@gloo-work-portal/validators/campaign";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateCampaignSchema & { id: string };

export const updateCampaign = async (data: Data) => {
    const response = await apiInstance.patch(`/campaigns/${data.id}`, data);

    return response.data as UpdateCampaignApiResponse;
};

export const useUpdateCampaign = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateCampaign(data),
        mutationKey: ["campaigns", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
        },
    });
};
