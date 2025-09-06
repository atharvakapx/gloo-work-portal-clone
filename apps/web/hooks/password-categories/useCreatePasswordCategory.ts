import { apiInstance } from "@/lib/api";
import type { CreatePasswordCategoryApiResponse } from "@gloo-work-portal/api-types";
import type { CreatePasswordCategorySchema } from "@gloo-work-portal/validators/password-category";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreatePasswordCategorySchema;

export const createPasswordCategory = async (data: Data) => {
    const response = await apiInstance.post("/password-categories", data);

    return response.data as CreatePasswordCategoryApiResponse;
};

export const useCreatePasswordCategory = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createPasswordCategory(data),
        mutationKey: ["password-categories", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["password-categories"],
            });
        },
    });
};
