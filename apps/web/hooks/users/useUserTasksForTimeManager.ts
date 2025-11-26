import { apiInstance } from "@/lib/api";
import type { Task } from "@gloo-work-portal/api-types";
import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
};

export async function getUserTasksForTimeManager(params: Params) {
    const url = `/users/${params.userId}/time-entries/tasks`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetUserTasksForTimeManagerApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserTasksForTimeManager(params: Params) {
    return useQuery({
        queryKey: ["user-tasks-time-manager", { params }],
        queryFn: () => getUserTasksForTimeManager(params),
        enabled: !!params.userId,
    });
}
