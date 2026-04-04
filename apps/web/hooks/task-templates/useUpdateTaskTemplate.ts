import { apiInstance } from "@/lib/api";
import type { UpdateTaskTemplateApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTaskTemplateSchema } from "@gloo-work-portal/validators/task-template";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTaskTemplateSchema & { id: string };

export const updateTaskTemplate = async (data: Data) => {
    const { id, ...body } = data;
    const response = await apiInstance.patch(`/task-templates/${id}`, body);

    return response.data as UpdateTaskTemplateApiResponse;
};

export const useUpdateTaskTemplate = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTaskTemplate(data),
        mutationKey: ["task-templates", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-templates"],
            });
        },
    });
};
