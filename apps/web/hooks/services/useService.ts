import { apiInstance } from "@/lib/api";
import type { GetServiceByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getService(serviceId?: string) {
    const response = await apiInstance.get(`/services/${serviceId}`);

    const responseData = response.data as GetServiceByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useService(serviceId: string) {
    return useQuery({
        queryKey: ["services", { serviceId }],
        queryFn: () => getService(serviceId),
    });
}
