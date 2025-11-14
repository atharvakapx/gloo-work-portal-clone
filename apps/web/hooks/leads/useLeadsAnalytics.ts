import { apiInstance } from "@/lib/api";
import type { GetLeadAnalyticsApiResponse } from "@gloo-work-portal/api-types";
import type { Filter } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    filter?: Filter;
};

export async function getLeadsAnalytics(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.filter) {
        searchParams.append("filter", JSON.stringify(params.filter));
    }

    const url = `/lead/analytics${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetLeadAnalyticsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeadsAnalytics(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["leads-analytics", { params }],
        queryFn: () => getLeadsAnalytics(params),
        enabled,
    });
}
