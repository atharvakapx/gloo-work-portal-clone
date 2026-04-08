import { apiInstance } from "@/lib/api";
import type { DeleteTemplateSubtaskApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = { templateId: string; subtaskId: string };

export const useDeleteTemplateSubtask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Data) => {
            const response = await apiInstance.delete(
                `/task-templates/${data.templateId}/subtasks/${data.subtaskId}`
            );
            return response.data as DeleteTemplateSubtaskApiResponse;
        },
        mutationKey: ["template-subtasks", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
