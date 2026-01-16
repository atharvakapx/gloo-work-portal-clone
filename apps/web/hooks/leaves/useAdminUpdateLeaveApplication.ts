import { apiInstance } from "@/lib/api";
import type { UpdateLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateLeaveApplicationSchema & { id: string };

async function adminUpdateLeaveApplication(data: Data) {
    const { id, ...rest } = data;
    const response = await apiInstance.patch(`/admin/leaves/${id}`, rest);

    return response.data as UpdateLeaveApplicationApiResponse;
}

export function useAdminUpdateLeaveApplication() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => adminUpdateLeaveApplication(data),
        mutationKey: ["leave-applications", { type: "admin-update" }],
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
