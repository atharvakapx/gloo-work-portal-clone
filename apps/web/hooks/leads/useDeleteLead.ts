import { apiInstance } from "@/lib/api";
import type { DeleteLeadApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteLead = async (id: string) => {
    const response = await apiInstance.delete(`/leads/${id}`);

    return response.data as DeleteLeadApiResponse;
};

export const useDeleteLead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteLead(id),
        mutationKey: ["leads", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["leads"] });
        },
    });
};
