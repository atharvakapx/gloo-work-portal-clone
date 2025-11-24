import { apiInstance } from "@/lib/api";
import type { GetTaskSubmissionsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    taskId: string;
};

export async function getAllTaskSubmissions(params?: Params) {
    const url = `/tasks/${params?.taskId}/submissions`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetTaskSubmissionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTaskSubmissions(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["task-submissions", { params }],
        queryFn: () => getAllTaskSubmissions(params),
        enabled,
    });
}
