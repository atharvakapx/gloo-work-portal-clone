import { apiInstance } from "@/lib/api";
import type { UpdateProjectAccessApiResponse } from "@gloo-work-portal/api-types";
import type { CreateProjectAccessSchema } from "@gloo-work-portal/validators/project-access";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateProjectAccessSchema & { projectId: string };

export const updateProjectAccess = async (data: Data) => {
    const response = await apiInstance.patch(
        `/projects/${data.projectId}/access`,
        data
    );

    return response.data as UpdateProjectAccessApiResponse;
};

export const useUpdateProjectAccess = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateProjectAccess(data),
        mutationKey: ["projects", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["projects"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["user-projects"],
            });
        },
    });
};
