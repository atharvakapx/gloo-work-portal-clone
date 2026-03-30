import { apiInstance } from "@/lib/api";
import type { CancelLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function cancelLeaveApplication(id: string) {
    const response = await apiInstance.delete(`/leaves/${id}`);

    return response.data as CancelLeaveApplicationApiResponse;
}

export function useCancelLeaveApplication() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => cancelLeaveApplication(id),
        mutationKey: ["leave-applications", { type: "cancel" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-applications"],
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
