import { apiInstance } from "@/lib/api";
import type { UpdateServiceApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateServiceSchema } from "@gloo-work-portal/validators/service";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateServiceSchema & { id: string };

export const updateService = async (data: Data) => {
    const response = await apiInstance.patch(`/services/${data.id}`, data);

    return response.data as UpdateServiceApiResponse;
};

export const useUpdateService = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateService(data),
        mutationKey: ["services", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["services"] });
        },
    });
};
