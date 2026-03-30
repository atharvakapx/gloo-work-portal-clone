import { apiInstance } from "@/lib/api";
import type { GetQuotationProjectDetailApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getQuotationProject(projectId: string) {
    const response = await apiInstance.get(`/quotations/projects/${projectId}`);

    const responseData = response.data as GetQuotationProjectDetailApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useQuotationProject(projectId: string, enabled = true) {
    return useQuery({
        queryKey: ["quotations", "projects", { projectId }],
        queryFn: () => getQuotationProject(projectId),
        enabled,
    });
}
