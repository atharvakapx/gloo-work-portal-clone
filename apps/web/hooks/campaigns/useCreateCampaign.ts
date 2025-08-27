import { apiInstance } from "@/lib/api";
import type { CreateCampaignApiResponse } from "@gloo-work-portal/api-types";
import type { CreateCampaignSchema } from "@gloo-work-portal/validators/campaign";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateCampaignSchema;

export const createCampaign = async (data: Data) => {
    const response = await apiInstance.post("/campaigns", data);

    return response.data as CreateCampaignApiResponse;
};

export const useCreateCampaign = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createCampaign(data),
        mutationKey: ["campaigns", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
        },
    });
};
