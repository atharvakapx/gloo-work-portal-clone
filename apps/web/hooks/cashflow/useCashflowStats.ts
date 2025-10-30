import { apiInstance } from "@/lib/api";
import type { GetCashflowOverviewResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getCashflowStats() {
    const url = `/cashflow/stats`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCashflowOverviewResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCashflowStats() {
    return useQuery({
        queryKey: ["cashflow-stats"],
        queryFn: () => getCashflowStats(),
    });
}
