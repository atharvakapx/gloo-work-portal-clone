import { apiInstance } from "@/lib/api";
import type { GetPasswordByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getPassword(passwordId?: string) {
    const response = await apiInstance.get(`/passwords/${passwordId}`);

    const responseData = response.data as GetPasswordByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function usePassword(passwordId: string) {
    return useQuery({
        queryKey: ["passwords", { passwordId }],
        queryFn: () => getPassword(passwordId),
    });
}
