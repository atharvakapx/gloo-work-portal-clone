import { apiInstance } from "@/lib/api";
import type { UpdateTemplateSubtaskApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTemplateSubtaskSchema } from "@gloo-work-portal/validators/template-subtask";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTemplateSubtaskSchema & {
    templateId: string;
    subtaskId: string;
};

export const useUpdateTemplateSubtask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Data) => {
            const { templateId, subtaskId, ...body } = data;
            const response = await apiInstance.patch(
                `/task-templates/${templateId}/subtasks/${subtaskId}`,
                body
            );
            return response.data as UpdateTemplateSubtaskApiResponse;
        },
        mutationKey: ["template-subtasks", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
