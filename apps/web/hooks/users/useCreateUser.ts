import { apiInstance } from "@/lib/api";
import type { CreateUserApiResponse } from "@gloo-work-portal/api-types";
import type { CreateUserSchema } from "@gloo-work-portal/validators/user";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateUserSchema;

export const createUser = async (data: Data) => {
    const response = await apiInstance.post("/users", data);

    return response.data as CreateUserApiResponse;
};

export const useCreateUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createUser(data),
        mutationKey: ["users", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] });
            await queryClient.invalidateQueries({
                queryKey: ["team-directory-users"],
            });
        },
    });
};
