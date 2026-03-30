import { apiInstance } from "@/lib/api";
import type { GetUserLeaveBreakdownApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    year?: number;
    page?: number;
    limit?: number;
    search?: string;
};

async function getUserLeaveBreakdown(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.year) {
        searchParams.append("year", params.year.toString());
    }

    if (params.page) {
        searchParams.append("page", params.page.toString());
    }

    if (params.limit) {
        searchParams.append("limit", params.limit.toString());
    }

    if (params.search) {
        searchParams.append("search.by", "name");
        searchParams.append("search.value", params.search);
    }

    const url = `/admin/leaves/user-breakdown?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetUserLeaveBreakdownApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserLeaveBreakdown(params: Params = {}) {
    return useQuery({
        queryKey: ["user-leave-breakdown", { params }],
        queryFn: () => getUserLeaveBreakdown(params),
    });
}
