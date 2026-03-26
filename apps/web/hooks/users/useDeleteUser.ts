import { apiInstance } from "@/lib/api";
import type { DeleteUserApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteUser = async (userId: string) => {
    const response = await apiInstance.delete(`/users/${userId}`);

    return response.data as DeleteUserApiResponse;
};

export const useDeleteUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => deleteUser(userId),
        mutationKey: ["users", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] });
            await queryClient.invalidateQueries({
                queryKey: ["team-directory-users"],
            });
        },
    });
};
