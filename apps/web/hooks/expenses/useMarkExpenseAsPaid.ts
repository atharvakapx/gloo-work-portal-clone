import { apiInstance } from "@/lib/api";
import type { UpdateExpenseApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const markExpenseAsPaid = async (id: string) => {
    const response = await apiInstance.patch(`/expenses/${id}/mark-as-paid`);

    return response.data as UpdateExpenseApiResponse;
};

export const useMarkExpenseAsPaid = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => markExpenseAsPaid(id),
        mutationKey: ["expenses", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["expenses"] });
        },
    });
};
