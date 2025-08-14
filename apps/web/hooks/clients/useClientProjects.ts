import { apiInstance } from "@/lib/api";
import type { GetAllProjectsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getClientProjects(clientId?: string) {
    const response = await apiInstance.get(`/clients/${clientId}/projects`);

    const responseData = response.data as GetAllProjectsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useClientProjects(clientId: string) {
    return useQuery({
        queryKey: ["client-projects", { clientId }],
        queryFn: () => getClientProjects(clientId),
    });
}
