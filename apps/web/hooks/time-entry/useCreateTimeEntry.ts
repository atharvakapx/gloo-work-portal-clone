import { apiInstance } from "@/lib/api";
import type { CreateTimeEntryApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTimeEntrySchema;

export const createTimeEntry = async (data: Data) => {
    const response = await apiInstance.post("/time-entries", data);

    return response.data as CreateTimeEntryApiResponse;
};

export const useCreateTimeEntry = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTimeEntry(data),
        mutationKey: ["time-entries", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["time-entries"] });
        },
    });
};
