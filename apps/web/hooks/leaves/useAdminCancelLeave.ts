import { apiInstance } from "@/lib/api";
import type { CancelLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function adminCancelLeave(id: string) {
    const response = await apiInstance.patch(`/admin/leaves/${id}/cancel`);

    return response.data as CancelLeaveApplicationApiResponse;
}

export function useAdminCancelLeave() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => adminCancelLeave(id),
        mutationKey: ["leave-applications", { type: "admin-cancel" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-applications"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["admin-leave-applications"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["leave-balance"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
