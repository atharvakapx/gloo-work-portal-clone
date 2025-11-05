import { apiInstance } from "@/lib/api";
import type { CreateServiceApiResponse } from "@gloo-work-portal/api-types";
import type { CreateServiceSchema } from "@gloo-work-portal/validators/service";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateServiceSchema;

export const createService = async (data: Data) => {
    const response = await apiInstance.post("/services", data);

    return response.data as CreateServiceApiResponse;
};

export const useCreateService = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createService(data),
        mutationKey: ["services", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["services"] });
        },
    });
};
