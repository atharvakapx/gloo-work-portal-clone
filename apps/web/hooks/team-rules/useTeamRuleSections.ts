import { apiInstance } from "@/lib/api";
import type { GetAllTeamRuleSectionsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getTeamRuleSections() {
    const response = await apiInstance.get("/team-rules");

    const responseData = response.data as GetAllTeamRuleSectionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTeamRuleSections(options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: ["team-rule-sections"],
        queryFn: () => getTeamRuleSections(),
        staleTime: 5 * 60 * 1000, // 5 minutes
        enabled: options?.enabled,
    });
}
