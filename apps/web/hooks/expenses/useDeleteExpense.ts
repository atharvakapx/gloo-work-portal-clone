import { apiInstance } from "@/lib/api";
import type { DeleteExpenseApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteExpense = async (id: string) => {
    const response = await apiInstance.delete(`/expenses/${id}`);

    return response.data as DeleteExpenseApiResponse;
};

export const useDeleteExpense = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteExpense(id),
        mutationKey: ["expenses", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["expenses"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-expenses"],
            });
        },
    });
};
