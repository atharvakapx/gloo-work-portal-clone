import { apiInstance } from "@/lib/api";
import type { CreateTaskTemplateCategoryApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTaskTemplateCategorySchema } from "@gloo-work-portal/validators/task-template-category";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTaskTemplateCategorySchema;

export const createTaskTemplateCategory = async (data: Data) => {
    const response = await apiInstance.post("/task-template-categories", data);

    return response.data as CreateTaskTemplateCategoryApiResponse;
};

export const useCreateTaskTemplateCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTaskTemplateCategory(data),
        mutationKey: ["task-template-categories", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-template-categories"],
            });
        },
    });
};
