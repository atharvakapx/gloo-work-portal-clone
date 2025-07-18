import { apiInstance } from "@/lib/api";
import type { GetAllExpensesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {};

export async function getAllExpenses(params?: Params) {
    const searchParams = new URLSearchParams();

    const url = `/expenses?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllExpensesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useExpenses(params?: Params) {
    return useQuery({
        queryKey: ["expenses", { params }],
        queryFn: () => getAllExpenses(params),
    });
}
