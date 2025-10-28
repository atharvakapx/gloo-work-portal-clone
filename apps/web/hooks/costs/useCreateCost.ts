import { apiInstance } from "@/lib/api";
import type { CreateCostApiResponse } from "@gloo-work-portal/api-types";
import type { CreateCostSchema } from "@gloo-work-portal/validators/cost";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateCostSchema;

export const createCost = async (data: Data) => {
    const response = await apiInstance.post("/costs", data);

    return response.data as CreateCostApiResponse;
};

export const useCreateCost = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createCost(data),
        mutationKey: ["costs", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["costs"] });
        },
    });
};
