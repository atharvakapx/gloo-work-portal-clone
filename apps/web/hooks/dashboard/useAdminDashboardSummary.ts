import { apiInstance } from "@/lib/api";
import type { GetAdminDashboardSummaryApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getAdminDashboardSummary() {
    const response = await apiInstance.get("/dashboard/admin-summary");

    const responseData = response.data as GetAdminDashboardSummaryApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useAdminDashboardSummary(isAdmin: boolean) {
    return useQuery({
        queryKey: ["admin-dashboard-summary"],
        queryFn: getAdminDashboardSummary,
        enabled: isAdmin,
    });
}
