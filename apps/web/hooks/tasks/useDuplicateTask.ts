import { apiInstance } from "@/lib/api";
import type { DuplicateTaskApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type DuplicateTaskData = {
    taskId: string;
    includeSubtasks: boolean;
};

export const duplicateTask = async (data: DuplicateTaskData) => {
    const response = await apiInstance.post(`/tasks/${data.taskId}/duplicate`, {
        includeSubtasks: data.includeSubtasks,
    });

    return response.data as DuplicateTaskApiResponse;
};

export const useDuplicateTask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: DuplicateTaskData) => duplicateTask(data),
        mutationKey: ["tasks", { type: "duplicate" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["tasks"] });
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
        },
    });
};
