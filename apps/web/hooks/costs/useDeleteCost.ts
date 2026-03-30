import { apiInstance } from "@/lib/api";
import type { DeleteCostApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteCost = async (costId: string) => {
    const response = await apiInstance.delete(`/costs/${costId}`);

    return response.data as DeleteCostApiResponse;
};

export function useDeleteCost() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (costId: string) => deleteCost(costId),
        mutationKey: ["costs", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["costs"] });
        },
    });
}
