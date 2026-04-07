import { apiInstance } from "@/lib/api";
import type { GetTeamCapacityApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

async function getTeamCapacity(
    startDate: string,
    endDate: string,
    period: string
) {
    const response = await apiInstance.get("/dashboard/team-capacity", {
        params: { startDate, endDate, period },
    });

    const responseData = response.data as GetTeamCapacityApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTeamCapacity(
    startDate: string,
    endDate: string,
    period: string
) {
    return useQuery({
        queryKey: ["team-capacity", startDate, endDate, period],
        queryFn: () => getTeamCapacity(startDate, endDate, period),
        enabled: !!startDate && !!endDate,
    });
}
