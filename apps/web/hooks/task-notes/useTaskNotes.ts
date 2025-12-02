import { apiInstance } from "@/lib/api";
import type { GetTaskNotesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    taskId: string;
};

export async function getAllTaskNotes(params?: Params) {
    const url = `/tasks/${params?.taskId}/notes`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetTaskNotesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTaskNotes(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["task-notes", { params }],
        queryFn: () => getAllTaskNotes(params),
        enabled,
    });
}
