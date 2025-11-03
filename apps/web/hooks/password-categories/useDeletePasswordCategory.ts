import { apiInstance } from "@/lib/api";
import type { DeletePasswordCategoryApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deletePasswordCategory = async (name: string) => {
    const response = await apiInstance.delete(`/password-categories/${name}`);

    return response.data as DeletePasswordCategoryApiResponse;
};

export const useDeletePasswordCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (name: string) => deletePasswordCategory(name),
        mutationKey: ["password-categories", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["password-categories"],
            });
        },
    });
};
