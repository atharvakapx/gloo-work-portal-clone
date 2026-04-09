import { apiInstance } from "@/lib/api";
import type { UpdateTaskTemplateCategoryApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTaskTemplateCategorySchema } from "@gloo-work-portal/validators/task-template-category";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTaskTemplateCategorySchema & { id: string };

export const updateTaskTemplateCategory = async (data: Data) => {
    const { id, ...body } = data;
    const response = await apiInstance.patch(
        `/task-template-categories/${id}`,
        body
    );

    return response.data as UpdateTaskTemplateCategoryApiResponse;
};

export const useUpdateTaskTemplateCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTaskTemplateCategory(data),
        mutationKey: ["task-template-categories", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-template-categories"],
            });
        },
    });
};
