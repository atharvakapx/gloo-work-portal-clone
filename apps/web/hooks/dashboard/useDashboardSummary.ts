import { apiInstance } from "@/lib/api";
import type { GetDashboardSummaryApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getDashboardSummary(userId: string) {
    const response = await apiInstance.get(
        `/users/${userId}/dashboard-summary`
    );

    const responseData = response.data as GetDashboardSummaryApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useDashboardSummary(userId: string) {
    return useQuery({
        queryKey: ["dashboard-summary", userId],
        queryFn: () => getDashboardSummary(userId),
        enabled: !!userId,
    });
}
