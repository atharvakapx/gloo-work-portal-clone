import { apiInstance } from "@/lib/api";
import type { DeleteDepartmentApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteDepartment = async (id: string) => {
    const response = await apiInstance.delete(`/departments/${id}`);

    return response.data as DeleteDepartmentApiResponse;
};

export const useDeleteDepartment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteDepartment(id),
        mutationKey: ["departments", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["departments"] });
        },
    });
};
