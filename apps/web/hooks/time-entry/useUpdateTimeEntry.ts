import { apiInstance } from "@/lib/api";
import type { UpdateTimeEntryApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTimeEntrySchema } from "@gloo-work-portal/validators/time-entry";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTimeEntrySchema & { id: string };

export const updateTimeEntry = async (data: Data) => {
    const response = await apiInstance.patch(`/time-entries/${data.id}`, data);

    return response.data as UpdateTimeEntryApiResponse;
};

export const useUpdateTimeEntry = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTimeEntry(data),
        mutationKey: ["time-entries", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["time-entries"] });
            await queryClient.invalidateQueries({ queryKey: ["tasks"] });
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
        },
    });
};
