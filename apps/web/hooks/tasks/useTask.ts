import { apiInstance } from "@/lib/api";
import type { GetTaskByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getTask(taskId: string) {
    const response = await apiInstance.get(`/tasks/${taskId}`);

    const responseData = response.data as GetTaskByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTask(taskId: string) {
    return useQuery({
        queryKey: ["tasks", { taskId }],
        queryFn: () => getTask(taskId),
        enabled: !!taskId,
    });
}
