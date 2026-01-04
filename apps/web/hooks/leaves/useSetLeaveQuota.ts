import { apiInstance } from "@/lib/api";
import type { SetLeaveQuotaApiResponse } from "@gloo-work-portal/api-types";
import type { SetAnnualLeaveQuotaSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = SetAnnualLeaveQuotaSchema;

async function setLeaveQuota(data: Data) {
    const response = await apiInstance.patch("/admin/leaves/quota", data);

    return response.data as SetLeaveQuotaApiResponse;
}

export function useSetLeaveQuota() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => setLeaveQuota(data),
        mutationKey: ["leave-balance", { type: "set-quota" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-balance"],
            });
        },
    });
}
