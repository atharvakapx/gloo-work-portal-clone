import { apiInstance } from "@/lib/api";
import type { GetLeadByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getLead(leadId: string) {
    const url = `/leads/${leadId}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetLeadByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLead(leadId: string, enabled = true) {
    return useQuery({
        queryKey: ["leads", { leadId }],
        queryFn: () => getLead(leadId),
        enabled,
    });
}
