import { apiInstance } from "@/lib/api";
import type { CreateProjectApiResponse } from "@gloo-work-portal/api-types";
import type { CreateProjectSchema } from "@gloo-work-portal/validators/project";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateProjectSchema;

export const createProject = async (data: Data) => {
    const response = await apiInstance.post("/projects", data);

    return response.data as CreateProjectApiResponse;
};

export const useCreateProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createProject(data),
        mutationKey: ["projects", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["projects"] });
        },
    });
};
