import { apiInstance } from "@/lib/api";
import type { GetTaskTemplateByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getTaskTemplateById(id: string) {
    const response = await apiInstance.get(`/task-templates/${id}`);

    const responseData = response.data as GetTaskTemplateByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTaskTemplate(id: string, enabled = true) {
    return useQuery({
        queryKey: ["task-templates", id],
        queryFn: () => getTaskTemplateById(id),
        enabled: enabled && !!id,
    });
}
