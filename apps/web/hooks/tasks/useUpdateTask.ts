import { apiInstance } from "@/lib/api";
import type { UpdateTaskApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTaskSchema } from "@gloo-work-portal/validators/task";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTaskSchema & { id: string };

export const updateTask = async (data: Data) => {
    const response = await apiInstance.patch(`/tasks/${data.id}`, data);

    return response.data as UpdateTaskApiResponse;
};

export const useUpdateTask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTask(data),
        mutationKey: ["tasks", "update"],
        onSuccess: async (data, variables) => {
            // PATCH now returns the full Task. Seed the per-task cache before
            // invalidating so consumers reading from cache (e.g. the inline
            // description editor's local state sync) see the canonical
            // persisted value immediately, instead of waiting for the refetch.
            if (data?.success && data.result) {
                queryClient.setQueryData(
                    ["tasks", { taskId: variables.id }],
                    data.result
                );
            }

            await queryClient.invalidateQueries({ queryKey: ["tasks"] });
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["time-entries"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["user-tasks-time-manager"],
            });
        },
    });
};
