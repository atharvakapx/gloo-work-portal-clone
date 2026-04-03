import { apiInstance } from "@/lib/api";
import type { DuplicateProjectApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type DuplicateProjectData = {
    projectId: string;
    includeTasks: boolean;
};

export const duplicateProject = async (data: DuplicateProjectData) => {
    const response = await apiInstance.post(
        `/projects/${data.projectId}/duplicate`,
        {
            includeTasks: data.includeTasks,
        }
    );

    return response.data as DuplicateProjectApiResponse;
};

export const useDuplicateProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: DuplicateProjectData) => duplicateProject(data),
        mutationKey: ["projects", { type: "duplicate" }],
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["projects"] }),
                queryClient.invalidateQueries({
                    queryKey: ["user-projects"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["project-tasks"],
                }),
                queryClient.invalidateQueries({ queryKey: ["tasks"] }),
            ]);
        },
    });
};
