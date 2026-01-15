import { apiInstance } from "@/lib/api";
import type { GetAllLeadsApiResponse } from "@gloo-work-portal/api-types";
import { LEAD_TYPE } from "@gloo-work-portal/constants/db";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
};

export async function searchPitchLeads(params: Params) {
    const searchParams = new URLSearchParams();

    // Limit to 20 results for dropdown
    searchParams.append("limit", "20");

    // Filter by pitch type
    const filter = { type: LEAD_TYPE.PITCH };
    searchParams.append("filter", JSON.stringify(filter));

    // Add search query if provided
    if (params?.q) {
        searchParams.append("search.by", "projectName");
        searchParams.append("search.value", params.q);
    }

    const url = `/leads?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllLeadsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result.leads;
}

export function useSearchPitchLeads(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-pitch-leads", { params }],
        queryFn: () => searchPitchLeads(params),
        enabled,
    });
}
