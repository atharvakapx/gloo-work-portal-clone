import { apiInstance } from "@/lib/api";
import type { GetUserTasksForTimeManagerApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
    startDate?: string;
    dueDatePeriod?:
        | "this-week"
        | "this-month"
        | "next-month"
        | "overdue"
        | "this-year";
};

export async function getUserTasksForTimeManager(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.startDate) {
        searchParams.append("startDate", params.startDate);
    }

    if (params.dueDatePeriod) {
        searchParams.append("dueDatePeriod", params.dueDatePeriod);
    }

    const queryString = searchParams.toString();
    const url = `/users/${params.userId}/time-entries/tasks${queryString ? `?${queryString}` : ""}`;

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
