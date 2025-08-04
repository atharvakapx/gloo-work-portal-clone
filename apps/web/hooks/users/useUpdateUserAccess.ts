import { apiInstance } from "@/lib/api";
import type { UpdateUserAccessApiResponse } from "@gloo-work-portal/api-types";
import type { CreateUserAccessSchema } from "@gloo-work-portal/validators/access";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateUserAccessSchema & { userId: string };

export const updateUserAccess = async (data: Data) => {
    const response = await apiInstance.patch(
        `/users/${data.userId}/access`,
        data
    );

    return response.data as UpdateUserAccessApiResponse;
};

export const useUpdateUserAccess = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateUserAccess(data),
        mutationKey: ["users", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });
        },
    });
};
