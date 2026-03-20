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
        mutationKey: ["tasks", { type: "update" }],
        onSuccess: async () => {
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
