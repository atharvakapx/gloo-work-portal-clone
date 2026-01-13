import { apiInstance } from "@/lib/api";
import type { GetProjectTimeStatsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getProjectTimeStats(projectId: string) {
    const url = `/projects/${projectId}/time-stats`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetProjectTimeStatsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useProjectTimeStats(projectId: string) {
    return useQuery({
        queryKey: ["project-time-stats", projectId],
        queryFn: () => getProjectTimeStats(projectId),
        enabled: !!projectId,
    });
}
