import { apiInstance } from "@/lib/api";
import type { UpdateProjectApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateProjectSchema } from "@gloo-work-portal/validators/project";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateProjectSchema & { id: string };

export const updateProject = async (data: Data) => {
    const response = await apiInstance.patch(`/projects/${data.id}`, data);
    return response.data as UpdateProjectApiResponse;
};

export const useUpdateProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateProject(data),
        mutationKey: ["projects", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["projects"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-projects"],
            });
        },
    });
};
