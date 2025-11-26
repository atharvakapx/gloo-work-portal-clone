import { apiInstance } from "@/lib/api";
import type { GetUserByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getUser(userId?: string) {
    const response = await apiInstance.get(`/users/${userId}`);

    const responseData = response.data as GetUserByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUser(userId: string, enabled = true) {
    return useQuery({
        queryKey: ["users", { userId }],
        queryFn: () => getUser(userId),
        enabled: enabled && !!userId,
    });
}
