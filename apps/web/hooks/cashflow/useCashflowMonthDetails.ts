import { apiInstance } from "@/lib/api";
import type { GetCashflowMonthDetailsResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getCashflowMonthDetails(month: string) {
    const url = `/cashflow/month/${encodeURIComponent(month)}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCashflowMonthDetailsResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCashflowMonthDetails(month: string) {
    return useQuery({
        queryKey: ["cashflow-month-details", month],
        queryFn: () => getCashflowMonthDetails(month),
        enabled: !!month,
    });
}
