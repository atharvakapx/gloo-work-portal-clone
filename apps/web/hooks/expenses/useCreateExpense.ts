import { apiInstance } from "@/lib/api";
import type { CreateExpenseApiResponse } from "@gloo-work-portal/api-types";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateExpenseSchema;

export const createExpense = async (data: Data) => {
    const response = await apiInstance.post("/expenses", data);

    return response.data as CreateExpenseApiResponse;
};

export const useCreateExpense = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createExpense(data),
        mutationKey: ["expenses", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["expenses"] });
        },
    });
};
