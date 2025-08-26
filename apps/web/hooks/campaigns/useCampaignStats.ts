import { apiInstance } from "@/lib/api";
import type { GetCampaignStatsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getCampaignsStats() {
    const response = await apiInstance.get(`/campaign/stats`);

    const responseData = response.data as GetCampaignStatsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCampaignsStats(enabled = true) {
    return useQuery({
        queryKey: ["campaigns-stats"],
        queryFn: () => getCampaignsStats(),
        enabled,
    });
}
