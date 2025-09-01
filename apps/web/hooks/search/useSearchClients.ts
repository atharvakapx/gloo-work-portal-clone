import { apiInstance } from "@/lib/api";
import type { GetSearchClientsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
};

export async function getSearchClients(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    const url = `/search/clients?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetSearchClientsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchClients(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-clients", { params }],
        queryFn: () => getSearchClients(params),
        enabled,
    });
}
