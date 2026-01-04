import { apiInstance } from "@/lib/api";
import type { GetLeaveApplicationByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getLeaveApplicationById(id: string) {
    const response = await apiInstance.get(`/leaves/${id}`);

    const responseData = response.data as GetLeaveApplicationByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useLeaveApplicationById(id: string | undefined) {
    return useQuery({
        queryKey: ["leave-applications", { id }],
        queryFn: () => getLeaveApplicationById(id!),
        enabled: !!id,
    });
}
