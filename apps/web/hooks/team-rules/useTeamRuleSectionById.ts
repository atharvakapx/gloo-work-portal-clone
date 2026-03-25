import { apiInstance } from "@/lib/api";
import type { GetTeamRuleSectionByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getTeamRuleSectionById(id: string) {
    const response = await apiInstance.get(`/admin/team-rules/${id}`);

    const responseData = response.data as GetTeamRuleSectionByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTeamRuleSectionById(id: string) {
    return useQuery({
        queryKey: ["admin-team-rule-sections", id],
        queryFn: () => getTeamRuleSectionById(id),
        enabled: !!id,
    });
}
