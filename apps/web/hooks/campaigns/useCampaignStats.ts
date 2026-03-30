import { apiInstance } from "@/lib/api";
import type { GetCampaignStatsApiResponse } from "@gloo-work-portal/api-types";
import type { Filter } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    filter?: Filter;
};

export async function getCampaignsStats(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.filter) {
        searchParams.append("filter", JSON.stringify(params.filter));
    }

    const url = `/campaign/stats${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCampaignStatsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCampaignsStats(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["campaigns-stats", params],
        queryFn: () => getCampaignsStats(params),
        enabled,
    });
}
