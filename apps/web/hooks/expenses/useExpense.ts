import { apiInstance } from "@/lib/api";
import type { GetExpenseByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getExpense(expenseId: string) {
    const url = `/expenses/${expenseId}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetExpenseByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useExpense(expenseId: string) {
    return useQuery({
        queryKey: ["expenses", { expenseId }],
        queryFn: () => getExpense(expenseId),
        enabled: !!expenseId,
    });
}
