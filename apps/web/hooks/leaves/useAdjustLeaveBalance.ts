import { apiInstance } from "@/lib/api";
import type { AdjustLeaveBalanceApiResponse } from "@gloo-work-portal/api-types";
import type { AdjustLeaveBalanceSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = AdjustLeaveBalanceSchema;

async function adjustLeaveBalance(data: Data) {
    const response = await apiInstance.patch(
        "/admin/leaves/balance/adjust",
        data
    );

    return response.data as AdjustLeaveBalanceApiResponse;
}

export function useAdjustLeaveBalance() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => adjustLeaveBalance(data),
        mutationKey: ["leave-balance", { type: "adjust" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-balance"],
            });
        },
    });
}
