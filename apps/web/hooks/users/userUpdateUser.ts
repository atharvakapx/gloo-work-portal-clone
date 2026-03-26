import { apiInstance } from "@/lib/api";
import type { UpdateUserApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateUserSchema } from "@gloo-work-portal/validators/user";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateUserSchema & { id: string };

export const updateUser = async (data: Data) => {
    const response = await apiInstance.patch(`/users/${data.id}`, data);

    return response.data as UpdateUserApiResponse;
};

export const useUpdateUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateUser(data),
        mutationKey: ["users", { type: "update" }],
        onSuccess: async (_, variables) => {
            // Invalidate both the list and the specific user query
            await queryClient.invalidateQueries({ queryKey: ["users"] });
            await queryClient.invalidateQueries({
                queryKey: ["users", { userId: variables.id }],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-directory-users"],
            });
        },
    });
};
