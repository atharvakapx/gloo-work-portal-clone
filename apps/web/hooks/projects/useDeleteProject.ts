import { apiInstance } from "@/lib/api";
import type { DeleteProjectApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteProject = async (id: string) => {
    const response = await apiInstance.delete(`/projects/${id}`);

    return response.data as DeleteProjectApiResponse;
};

export const useDeleteProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteProject(id),
        mutationKey: ["projects", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["projects"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-projects"],
            });
        },
    });
};
