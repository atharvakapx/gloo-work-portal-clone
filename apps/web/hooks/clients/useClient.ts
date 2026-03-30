import { apiInstance } from "@/lib/api";
import type { GetClientByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getClient(clientId?: string) {
    const response = await apiInstance.get(`/clients/${clientId}`);

    const responseData = response.data as GetClientByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useClient(clientId: string, enabled = true) {
    return useQuery({
        queryKey: ["clients", { clientId }],
        queryFn: () => getClient(clientId),
        enabled,
    });
}
