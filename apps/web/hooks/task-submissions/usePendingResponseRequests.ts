import { apiInstance } from "@/lib/api";
import type { GetTaskSubmissionsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
};

export async function getPendingResponseRequests(params: Params) {
    const url = `/users/${params.userId}/response-requests`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetTaskSubmissionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function usePendingResponseRequests(params: Params) {
    return useQuery({
        queryKey: ["pending-response-requests", { params }],
        queryFn: () => getPendingResponseRequests(params),
        enabled: !!params.userId,
    });
}
