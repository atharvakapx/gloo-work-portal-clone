import { apiInstance } from "@/lib/api";
import type { UpdateClientApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateClientSchema } from "@gloo-work-portal/validators/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateClientSchema & { id: string };

export const updateClient = async (data: Data) => {
    const response = await apiInstance.patch(`/clients/${data.id}`, data);
    return response.data as UpdateClientApiResponse;
};

export const useUpdateClient = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateClient(data),
        mutationKey: ["clients", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
        },
    });
};
