import { apiInstance } from "@/lib/api";
import type { CreateTaskApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTaskSchema } from "@gloo-work-portal/validators/task";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTaskSchema & { projectId: string };

export const createProjectTask = async (data: Data) => {
    const response = await apiInstance.post(
        `/projects/${data.projectId}/tasks`,
        data
    );

    return response.data as CreateTaskApiResponse;
};

export const useCreateProjectTask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createProjectTask(data),
        mutationKey: ["project-tasks", { type: "create" }],
        onSuccess: async (_, variables) => {
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["tasks"],
            });
            // Invalidate time stats for the project
            await queryClient.invalidateQueries({
                queryKey: ["project-time-stats", variables.projectId],
            });
        },
    });
};
