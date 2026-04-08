import { apiInstance } from "@/lib/api";
import type { CreateTemplateSubtaskApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTemplateSubtaskSchema } from "@gloo-work-portal/validators/template-subtask";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTemplateSubtaskSchema & { templateId: string };

export const useCreateTemplateSubtask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Data) => {
            const { templateId, ...body } = data;
            const response = await apiInstance.post(
                `/task-templates/${templateId}/subtasks`,
                body
            );
            return response.data as CreateTemplateSubtaskApiResponse;
        },
        mutationKey: ["template-subtasks", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
