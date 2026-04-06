import { apiInstance } from "@/lib/api";
import type { CreateTaskTemplateApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTaskTemplateSchema } from "@gloo-work-portal/validators/task-template";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTaskTemplateSchema;

export const createTaskTemplate = async (data: Data) => {
    const response = await apiInstance.post("/task-templates", data);

    return response.data as CreateTaskTemplateApiResponse;
};

export const useCreateTaskTemplate = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTaskTemplate(data),
        mutationKey: ["task-templates", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
