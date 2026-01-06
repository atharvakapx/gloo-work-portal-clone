import { apiInstance } from "@/lib/api";
import type { UpdateLeaveSettingsApiResponse } from "@gloo-work-portal/api-types";
import type { SetConcurrentLeaveLimitSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = SetConcurrentLeaveLimitSchema;

async function updateLeaveSettings(data: Data) {
    const response = await apiInstance.patch(
        "/admin/leaves/settings/concurrent-limit",
        data
    );

    return response.data as UpdateLeaveSettingsApiResponse;
}

export function useUpdateLeaveSettings() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateLeaveSettings(data),
        mutationKey: ["leave-settings", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-settings"],
            });
        },
    });
}
