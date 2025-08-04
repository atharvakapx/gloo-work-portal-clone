import { apiInstance } from "@/lib/api";
import type { GetAllExpensesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    userId: string;
};

export async function getUserExpenses(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    const url = `/users/${params.userId}/expenses?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllExpensesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserExpenses(params: Params) {
    return useQuery({
        queryKey: ["user-expenses", { params }],
        queryFn: () => getUserExpenses(params),
        enabled: !!params.userId,
    });
}
