import { apiInstance } from "@/lib/api";
import type { GetAllCostsApiResponse } from "@gloo-work-portal/api-types";
import type { Search, Sort } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
    // filter?: Filter;
};

export async function getAllCosts(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    if (params?.search?.by && params.search?.value) {
        searchParams.append("search.by", params.search.by);
        searchParams.append("search.value", params.search.value);
    }

    if (params?.sort?.by && params.sort?.value) {
        searchParams.append("sort.by", params.sort.by);
        searchParams.append("sort.value", params.sort.value);
    }

    // if (params?.filter) {
    //     for (const key in params.filter) {
    //         const value = params.filter[key];
    //         if (value !== undefined) {
    //             searchParams.append(`filter.${key}`, String(value));
    //         }
    //     }
    // }

    const url = `/costs?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllCostsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCosts(params?: Params) {
    return useQuery({
        queryKey: ["costs", { params }],
        queryFn: () => getAllCosts(params),
    });
}
