import { apiInstance } from "@/lib/api";
import type { GetLeaveApplicationsApiResponse } from "@gloo-work-portal/api-types";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import { useQuery } from "@tanstack/react-query";

type Params = {
    status?: LeaveApplicationStatusValue;
    year?: number;
    userId?: string;
    limit?: string;
    page?: string;
};

async function getAdminLeaveApplications(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.status) {
        searchParams.append("status", params.status);
    }

    if (params?.year) {
        searchParams.append("year", params.year.toString());
    }

    if (params?.userId) {
        searchParams.append("userId", params.userId);
    }

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    const url = `/admin/leaves?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetLeaveApplicationsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useAdminLeaveApplications(params?: Params) {
    return useQuery({
        queryKey: ["admin-leave-applications", { params }],
        queryFn: () => getAdminLeaveApplications(params),
    });
}
