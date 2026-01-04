import { apiInstance } from "@/lib/api";
import type { GetLeaveSettingsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getLeaveSettings() {
    const response = await apiInstance.get("/admin/leaves/settings");

    const responseData = response.data as GetLeaveSettingsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeaveSettings() {
    return useQuery({
        queryKey: ["leave-settings"],
        queryFn: () => getLeaveSettings(),
    });
}
