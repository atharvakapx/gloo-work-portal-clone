import { apiInstance } from "@/lib/api";
import type { GetQuotationByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getQuotation(quotationId: string) {
    const url = `/quotations/${quotationId}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetQuotationByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useQuotation(quotationId: string) {
    return useQuery({
        queryKey: ["quotations", { quotationId }],
        queryFn: () => getQuotation(quotationId),
        enabled: !!quotationId,
    });
}
