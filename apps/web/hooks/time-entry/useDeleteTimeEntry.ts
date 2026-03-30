import { apiInstance } from "@/lib/api";
import type { DeleteTimeEntryApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteTimeEntry = async (id: string) => {
    const response = await apiInstance.delete(`/time-entries/${id}`);

    return response.data as DeleteTimeEntryApiResponse;
};

export const useDeleteTimeEntry = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteTimeEntry(id),
        mutationKey: ["time-entries", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["time-entries"] });
            await queryClient.invalidateQueries({ queryKey: ["tasks"] });
            await queryClient.invalidateQueries({
                queryKey: ["project-tasks"],
            });
        },
    });
};
