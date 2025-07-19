import { apiInstance } from "@/lib/api";
import type { GetAllExpensesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getUserExpenses(userId: string) {
    const url = `/users/${userId}/expenses`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllExpensesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserExpenses(userId: string) {
    return useQuery({
        queryKey: ["user-expenses", { userId }],
        queryFn: () => getUserExpenses(userId),
        enabled: !!userId,
    });
}
