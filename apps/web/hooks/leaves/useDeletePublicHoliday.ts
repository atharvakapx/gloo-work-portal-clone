import { apiInstance } from "@/lib/api";
import type { DeletePublicHolidayApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function deletePublicHoliday(id: string) {
    const response = await apiInstance.delete(`/admin/public-holidays/${id}`);

    return response.data as DeletePublicHolidayApiResponse;
}

export function useDeletePublicHoliday() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deletePublicHoliday(id),
        mutationKey: ["public-holidays", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["public-holidays"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
