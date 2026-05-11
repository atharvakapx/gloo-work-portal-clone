import { apiInstance } from "@/lib/api";
import type { GetDepartmentOptionsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getDepartmentOptions() {
    const response = await apiInstance.get("/departments/options");

    const responseData = response.data as GetDepartmentOptionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useDepartmentOptions(enabled = true) {
    return useQuery({
        queryKey: ["departments", "options"],
        queryFn: getDepartmentOptions,
        enabled,
    });
}
