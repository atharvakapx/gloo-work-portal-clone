import { apiInstance } from "@/lib/api";
import type { DeleteServiceApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteService = async (serviceId: string) => {
    const response = await apiInstance.delete(`/services/${serviceId}`);

    return response.data as DeleteServiceApiResponse;
};

export const useDeleteService = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (serviceId: string) => deleteService(serviceId),
        mutationKey: ["services", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["services"] });
        },
    });
};
