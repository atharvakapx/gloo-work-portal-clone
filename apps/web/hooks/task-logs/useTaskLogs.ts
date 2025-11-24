"use client";

import { apiInstance } from "@/lib/api";
import type { GetTaskLogsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    taskId: string;
};

export async function getTaskLogs(params?: Params) {
    const response = await apiInstance.get(`/tasks/${params?.taskId}/logs`);
    const responseData = response.data as GetTaskLogsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTaskLogs(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["task-logs", { params }],
        queryFn: () => getTaskLogs(params),
        enabled,
    });
}
