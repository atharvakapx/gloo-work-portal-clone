import { apiInstance } from "@/lib/api";
import type { DeleteTaskApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteTask = async (id: string) => {
    const response = await apiInstance.delete(`/tasks/${id}`);

    return response.data as DeleteTaskApiResponse;
};

export const useDeleteTask = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteTask(id),
        mutationKey: ["tasks", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["tasks"] });
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["time-entries"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["project-time-stats"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["user-tasks-time-manager"],
            });
        },
    });
};
