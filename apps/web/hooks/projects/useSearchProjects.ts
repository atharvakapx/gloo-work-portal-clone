import { apiInstance } from "@/lib/api";
import type { GetSearchProjectsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
    type?: "retainer" | "project";
    clientId?: string;
};

export async function getSearchProjects(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    if (params?.type) {
        searchParams.append("type", params.type);
    }

    if (params?.clientId) {
        searchParams.append("clientId", params.clientId);
    }

    const url = `/projects/search?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetSearchProjectsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchProjects(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-projects", { params }],
        queryFn: () => getSearchProjects(params),
        enabled,
    });
}
