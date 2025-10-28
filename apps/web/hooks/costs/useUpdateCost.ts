import { apiInstance } from "@/lib/api";
import type { UpdateCostApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateCostSchema } from "@gloo-work-portal/validators/cost";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateCostSchema & { id: string };

export const updateCost = async (data: Data) => {
    const response = await apiInstance.patch(`/costs/${data.id}`, data);

    return response.data as UpdateCostApiResponse;
};

export function useUpdateCost() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateCost(data),
        mutationKey: ["costs", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["costs"] });
        },
    });
}
