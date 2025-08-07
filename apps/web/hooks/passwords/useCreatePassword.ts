import { apiInstance } from "@/lib/api";
import type { CreatePasswordApiResponse } from "@gloo-work-portal/api-types";
import type { CreatePasswordSchema } from "@gloo-work-portal/validators/password";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreatePasswordSchema;

export const createPassword = async (data: Data) => {
    const response = await apiInstance.post("/passwords", data);

    return response.data as CreatePasswordApiResponse;
};

export const useCreatePassword = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createPassword(data),
        mutationKey: ["passwords", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["passwords"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-passwords"],
            });
        },
    });
};
