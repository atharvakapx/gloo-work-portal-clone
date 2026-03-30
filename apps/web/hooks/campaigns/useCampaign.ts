import { apiInstance } from "@/lib/api";
import type { GetCampaignByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getCampaign(campaignId: string) {
    const response = await apiInstance.get(`/campaigns/${campaignId}`);

    const responseData = response.data as GetCampaignByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCampaign(campaignId: string) {
    return useQuery({
        queryKey: ["campaigns", { campaignId }],
        queryFn: () => getCampaign(campaignId),
    });
}
