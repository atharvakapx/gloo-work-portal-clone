import { apiInstance } from "@/lib/api";
import type { UpdateQuotationApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateQuotationSchema } from "@gloo-work-portal/validators/quotation";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateQuotationSchema & { id: string };

const updateQuotationRequest = async (data: Data) => {
    const response = await apiInstance.patch(`/quotations/${data.id}`, data);

    return response.data as UpdateQuotationApiResponse;
};

export const useUpdateQuotation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateQuotationRequest(data),
        mutationKey: ["quotations", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["quotations"] });
        },
    });
};
