import { apiInstance } from "@/lib/api";
import type { DeclineLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import type { DeclineLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = DeclineLeaveApplicationSchema & { id: string };

async function declineLeave(data: Data) {
    const { id, ...rest } = data;
    const response = await apiInstance.patch(
        `/admin/leaves/${id}/decline`,
        rest
    );

    return response.data as DeclineLeaveApplicationApiResponse;
}

export function useDeclineLeave() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => declineLeave(data),
        mutationKey: ["leave-applications", { type: "decline" }],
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
