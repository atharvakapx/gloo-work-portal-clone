import { apiInstance } from "@/lib/api";
import type { CreateClientApiResponse } from "@gloo-work-portal/api-types";
import type { CreateClientSchema } from "@gloo-work-portal/validators/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateClientSchema;

export const createClient = async (data: Data) => {
    const response = await apiInstance.post("/clients", data);

    return response.data as CreateClientApiResponse;
};

export const useCreateClient = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createClient(data),
        mutationKey: ["clients", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
        },
    });
};
