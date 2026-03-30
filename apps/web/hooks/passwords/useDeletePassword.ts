import { apiInstance } from "@/lib/api";
import type { DeletePasswordApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deletePassword = async (passwordId: string) => {
    const response = await apiInstance.delete(`/passwords/${passwordId}`);

    return response.data as DeletePasswordApiResponse;
};

export const useDeletePassword = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (passwordId: string) => deletePassword(passwordId),
        mutationKey: ["passwords", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["passwords"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-passwords"],
            });
        },
    });
};
