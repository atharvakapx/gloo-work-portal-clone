import { apiInstance } from "@/lib/api";
import type { GetDecryptedPasswordApiResponse } from "@gloo-work-portal/api-types";
import { useMutation } from "@tanstack/react-query";

export const decryptPassword = async (passwordId: string) => {
    const response = await apiInstance.get(`/passwords/${passwordId}/decrypt`);

    return response.data as GetDecryptedPasswordApiResponse;
};

export const useDecryptPassword = () => {
    return useMutation({
        mutationFn: (passwordId: string) => decryptPassword(passwordId),
        mutationKey: ["decrypt-password"],
    });
};
