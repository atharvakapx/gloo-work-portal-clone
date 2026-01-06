import { apiInstance } from "@/lib/api";
import type { DeleteBlockOutDateApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function deleteBlockOutDate(id: string) {
    const response = await apiInstance.delete(`/admin/block-out-dates/${id}`);

    return response.data as DeleteBlockOutDateApiResponse;
}

export function useDeleteBlockOutDate() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteBlockOutDate(id),
        mutationKey: ["block-out-dates", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["block-out-dates"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
