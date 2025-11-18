import { apiInstance } from "@/lib/api";
import type { CreateServiceCategoryApiResponse } from "@gloo-work-portal/api-types";
import type { CreateServiceCategorySchema } from "@gloo-work-portal/validators/service-category";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateServiceCategorySchema;

export const createServiceCategory = async (data: Data) => {
    const response = await apiInstance.post("/service-categories", data);

    return response.data as CreateServiceCategoryApiResponse;
};

export const useCreateServiceCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createServiceCategory(data),
        mutationKey: ["service-categories", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["service-categories"],
            });
        },
    });
};
