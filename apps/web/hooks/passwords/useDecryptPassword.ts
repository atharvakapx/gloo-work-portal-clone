import { apiInstance } from "@/lib/api";
import type { GetDecryptedPasswordApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export const decryptPassword = async (passwordId: string) => {
    const response = await apiInstance.get(`/passwords/${passwordId}/decrypt`);

    return response.data as GetDecryptedPasswordApiResponse;
};

export const useDecryptPassword = (passwordId: string, enabled = true) => {
    return useQuery({
        queryKey: ["decrypt-password", { passwordId }],
        queryFn: () => decryptPassword(passwordId),
        enabled,
        staleTime: 0,
        gcTime: 0,
    });
};
