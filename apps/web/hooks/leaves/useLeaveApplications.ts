import { apiInstance } from "@/lib/api";
import type { GetLeaveApplicationsApiResponse } from "@gloo-work-portal/api-types";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
    status?: LeaveApplicationStatusValue;
    year?: number;
    limit?: string;
    page?: string;
};

async function getLeaveApplications(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.status) {
        searchParams.append("status", params.status);
    }

    if (params.year) {
        searchParams.append("year", params.year.toString());
    }

    if (params.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params.page) {
        searchParams.append("page", params.page);
    }

    const url = `/users/${params.userId}/leaves?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetLeaveApplicationsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeaveApplications(params: Params) {
    return useQuery({
        queryKey: ["leave-applications", { params }],
        queryFn: () => getLeaveApplications(params),
        enabled: !!params.userId,
    });
}
