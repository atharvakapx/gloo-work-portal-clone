import { apiInstance } from "@/lib/api";
import type { GetCashflowOverviewResponse } from "@gloo-work-portal/api-types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export async function getCashflowStats(year?: number) {
    let url = `/cashflow/stats`;
    if (year) {
        url += `?year=${year}`;
    }

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCashflowOverviewResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCashflowStats(year?: number) {
    return useQuery({
        queryKey: ["cashflow-stats", year],
        queryFn: () => getCashflowStats(year),
        placeholderData: keepPreviousData,
    });
}
