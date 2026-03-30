import { apiInstance } from "@/lib/api";
import type { GetLeaveBalanceApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
    year?: number;
};

async function getLeaveBalance(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.year) {
        searchParams.append("year", params.year.toString());
    }

    const url = `/users/${params.userId}/leaves/balance?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetLeaveBalanceApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeaveBalance(params: Params) {
    return useQuery({
        queryKey: ["leave-balance", { params }],
        queryFn: () => getLeaveBalance(params),
        enabled: !!params.userId,
    });
}
