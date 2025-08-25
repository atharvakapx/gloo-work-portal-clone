import { apiInstance } from "@/lib/api";
import type { GetLeadAnalyticsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getLeadsAnalytics() {
    const response = await apiInstance.get(`/lead/analytics`);

    const responseData = response.data as GetLeadAnalyticsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeadsAnalytics(enabled = true) {
    return useQuery({
        queryKey: ["leads-analytics"],
        queryFn: () => getLeadsAnalytics(),
        enabled,
    });
}
