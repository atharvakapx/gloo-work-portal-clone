import { apiInstance } from "@/lib/api";
import type { GetLeaveApplicationsApiResponse } from "@gloo-work-portal/api-types";
import type { LeaveApplicationStatusValue } from "@gloo-work-portal/types/db";
import { useInfiniteQuery } from "@tanstack/react-query";

type Params = {
    status?: LeaveApplicationStatusValue;
    year?: number;
    userId?: string;
    leaveType?: string;
    startDateFrom?: string;
    startDateTo?: string;
    sortBy?: string;
    sortValue?: "asc" | "desc";
};

async function getAdminLeaveApplications(params?: Params & { page?: string }) {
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

    if (params?.leaveType) {
        searchParams.append("leaveType", params.leaveType);
    }

    if (params?.startDateFrom) {
        searchParams.append("startDateFrom", params.startDateFrom);
    }

    if (params?.startDateTo) {
        searchParams.append("startDateTo", params.startDateTo);
    }

    if (params?.sortBy) {
        searchParams.append("sort.by", params.sortBy);
    }

    if (params?.sortValue) {
        searchParams.append("sort.value", params.sortValue);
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
    return useInfiniteQuery({
        queryKey: ["admin-leave-applications", { params }],
        queryFn: ({ pageParam }) =>
            getAdminLeaveApplications({
                ...params,
                page: pageParam.toString(),
            }),
        getNextPageParam: (lastPage) =>
            lastPage.hasNextPage ? lastPage.nextPage : undefined,
        initialPageParam: 1,
    });
}
