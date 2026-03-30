import { apiInstance } from "@/lib/api";
import type { CreateLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import type { CreateLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateLeaveApplicationSchema;

async function applyOnBehalf(data: Data) {
    const response = await apiInstance.post(
        "/admin/leaves/apply-on-behalf",
        data
    );

    return response.data as CreateLeaveApplicationApiResponse;
}

export function useApplyOnBehalf() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => applyOnBehalf(data),
        mutationKey: ["leave-applications", { type: "apply-on-behalf" }],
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
