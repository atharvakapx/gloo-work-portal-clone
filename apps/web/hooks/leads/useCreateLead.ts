import { apiInstance } from "@/lib/api";
import type { CreateLeadApiResponse } from "@gloo-work-portal/api-types";
import type { CreateLeadSchema } from "@gloo-work-portal/validators/lead";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateLeadSchema;

export const createLead = async (data: Data) => {
    const response = await apiInstance.post("/leads", data);

    return response.data as CreateLeadApiResponse;
};

export const useCreateLead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createLead(data),
        mutationKey: ["leads", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["leads"] });
        },
    });
};
