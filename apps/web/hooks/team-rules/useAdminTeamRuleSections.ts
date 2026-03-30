import { apiInstance } from "@/lib/api";
import type { GetAllTeamRuleSectionsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getAdminTeamRuleSections() {
    const response = await apiInstance.get("/admin/team-rules");

    const responseData = response.data as GetAllTeamRuleSectionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useAdminTeamRuleSections() {
    return useQuery({
        queryKey: ["admin-team-rule-sections"],
        queryFn: () => getAdminTeamRuleSections(),
    });
}
