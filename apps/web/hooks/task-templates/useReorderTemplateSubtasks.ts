import { apiInstance } from "@/lib/api";
import type { ReorderTemplateSubtasksApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = {
    templateId: string;
    orderedIds: string[];
};

export const useReorderTemplateSubtasks = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ templateId, orderedIds }: Data) => {
            const response = await apiInstance.post(
                `/task-templates/${templateId}/subtasks/reorder`,
                { orderedIds }
            );
            return response.data as ReorderTemplateSubtasksApiResponse;
        },
        mutationKey: ["template-subtasks", { type: "reorder" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
