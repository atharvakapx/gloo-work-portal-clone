import { apiInstance } from "@/lib/api";
import type { GetCostByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getCost(id: string) {
    const url = `/costs?${id}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCostByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCost(id: string) {
    return useQuery({
        queryKey: ["costs", { id }],
        queryFn: () => getCost(id),
    });
}
