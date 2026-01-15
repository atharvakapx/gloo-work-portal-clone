import { apiInstance } from "@/lib/api";
import type { GetCashflowMonthDetailsResponse } from "@gloo-work-portal/api-types";
import { formatToLocalDateString } from "@gloo-work-portal/utils/date";
import { useQuery } from "@tanstack/react-query";

export async function getCashflowDateRange(startDate: string, endDate: string) {
    const url = `/cashflow/range?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCashflowMonthDetailsResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCashflowDateRange(
    startDate: Date | null,
    endDate: Date | null
) {
    return useQuery({
        queryKey: [
            "cashflow-date-range",
            startDate ? formatToLocalDateString(startDate) : null,
            endDate ? formatToLocalDateString(endDate) : null,
        ],
        queryFn: () => {
            if (!startDate || !endDate) {
                throw new Error("Start date and end date are required");
            }
            return getCashflowDateRange(
                formatToLocalDateString(startDate),
                formatToLocalDateString(endDate)
            );
        },
        enabled: !!startDate && !!endDate,
    });
}
