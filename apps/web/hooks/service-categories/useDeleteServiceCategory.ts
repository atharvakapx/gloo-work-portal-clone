import { apiInstance } from "@/lib/api";
import type { DeleteServiceCategoryApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteServiceCategory = async (id: string) => {
    const response = await apiInstance.delete(`/service-categories/${id}`);

    return response.data as DeleteServiceCategoryApiResponse;
};

export const useDeleteServiceCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteServiceCategory(id),
        mutationKey: ["service-categories", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["service-categories"],
            });
        },
    });
};
