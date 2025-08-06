import { apiInstance } from "@/lib/api";
import type { GetAllClientsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: string;
};

export async function getAllClients(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    if (params?.search) {
        searchParams.append("search", params.search);
    }

    const url = `/clients?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllClientsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useClients(params?: Params, enabled = true) {
    return useQuery({
        queryKey: ["clients", { params }],
        queryFn: () => getAllClients(params),
        enabled,
    });
}
