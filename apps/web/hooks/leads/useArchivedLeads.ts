import { apiInstance } from "@/lib/api";
import type { GetArchivedLeadsApiResponse } from "@gloo-work-portal/api-types";
import type { Filter, Search, Sort } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
    filter?: Filter;
};

export async function getArchivedLeads(params?: Params) {
    const searchParams = new URLSearchParams();

    // Set limit to 0 to disable pagination for kanban view
    searchParams.append("limit", "0");

    if (params?.search?.by && params.search?.value) {
        searchParams.append("search.by", params.search.by);
        searchParams.append("search.value", params.search.value);
    }

    if (params?.sort?.by && params.sort?.value) {
        searchParams.append("sort.by", params.sort.by);
        searchParams.append("sort.value", params.sort.value);
    }

    if (params?.filter) {
        searchParams.append("filter", JSON.stringify(params.filter));
    }

    const url = `/leads/archived?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetArchivedLeadsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useArchivedLeads(params?: Params) {
    return useQuery({
        queryKey: ["leads", "archived", { params }],
        queryFn: () => getArchivedLeads(params),
    });
}
