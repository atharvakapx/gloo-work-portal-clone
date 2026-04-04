import { apiInstance } from "@/lib/api";
import type { DeleteTaskTemplateCategoryApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteTaskTemplateCategory = async (id: string) => {
    const response = await apiInstance.delete(
        `/task-template-categories/${id}`
    );

    return response.data as DeleteTaskTemplateCategoryApiResponse;
};

export const useDeleteTaskTemplateCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteTaskTemplateCategory(id),
        mutationKey: ["task-template-categories", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-template-categories"],
            });
        },
    });
};
