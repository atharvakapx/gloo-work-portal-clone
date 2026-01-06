import { apiInstance } from "@/lib/api";
import type { ApproveLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function approveLeave(id: string) {
    const response = await apiInstance.patch(`/admin/leaves/${id}/approve`);

    return response.data as ApproveLeaveApplicationApiResponse;
}

export function useApproveLeave() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => approveLeave(id),
        mutationKey: ["leave-applications", { type: "approve" }],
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
