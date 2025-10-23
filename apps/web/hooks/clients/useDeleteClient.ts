import { apiInstance } from "@/lib/api";
import type { DeleteClientApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteClient = async (id: string) => {
    const response = await apiInstance.delete(`/clients/${id}`);

    return response.data as DeleteClientApiResponse;
};

export const useDeleteClient = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteClient(id),
        mutationKey: ["clients", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["clients"] });
        },
    });
};
