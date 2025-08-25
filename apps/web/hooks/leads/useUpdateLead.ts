import { apiInstance } from "@/lib/api";
import type { UpdateLeadApiResponse } from "@gloo-work-portal/api-types";
import type { UpdatePasswordSchema } from "@gloo-work-portal/validators/password";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdatePasswordSchema & { id: string };

export const updateLead = async (data: Data) => {
    const response = await apiInstance.patch(`/leads/${data.id}`, data);

    return response.data as UpdateLeadApiResponse;
};

export const useUpdateLead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateLead(data),
        mutationKey: ["leads", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["leads"] });
        },
    });
};
