import { apiInstance } from "@/lib/api";
import type { UpdatePasswordApiResponse } from "@gloo-work-portal/api-types";
import type { UpdatePasswordSchema } from "@gloo-work-portal/validators/password";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdatePasswordSchema & { id: string };

export const updatePassword = async (data: Data) => {
    const response = await apiInstance.patch(`/passwords/${data.id}`, data);

    return response.data as UpdatePasswordApiResponse;
};

export const useUpdatePassword = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updatePassword(data),
        mutationKey: ["passwords", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["passwords"] });
            await queryClient.invalidateQueries({
                queryKey: ["user-passwords"],
            });
        },
    });
};
