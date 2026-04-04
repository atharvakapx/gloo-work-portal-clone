import { apiInstance } from "@/lib/api";
import type { DeleteTaskTemplateApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteTaskTemplate = async (id: string) => {
    const response = await apiInstance.delete(`/task-templates/${id}`);

    return response.data as DeleteTaskTemplateApiResponse;
};

export const useDeleteTaskTemplate = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteTaskTemplate(id),
        mutationKey: ["task-templates", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
