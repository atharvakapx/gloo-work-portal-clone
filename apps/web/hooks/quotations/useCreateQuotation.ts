import { apiInstance } from "@/lib/api";
import type { CreateQuotationApiResponse } from "@gloo-work-portal/api-types";
import type { CreateQuotationSchema } from "@gloo-work-portal/validators/quotation";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateQuotationSchema;

export const createQuotation = async (data: Data) => {
    const response = await apiInstance.post("/quotations", data);

    return response.data as CreateQuotationApiResponse;
};

export const useCreateQuotation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createQuotation(data),
        mutationKey: ["quotations", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["quotations"],
            });
        },
    });
};
