import { apiInstance } from "@/lib/api";
import type { GetAllPasswordsApiResponse } from "@gloo-work-portal/api-types";
import type { Search, Sort } from "@gloo-work-portal/types/api";
import { useInfiniteQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
};

export async function getAllPasswords(params?: Params) {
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

    const url = `/passwords?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllPasswordsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function usePasswords(params?: Params) {
    return useInfiniteQuery({
        queryKey: ["passwords", { params }],
        queryFn: ({ pageParam }) =>
            getAllPasswords({ ...params, page: pageParam.toString() }),
        getNextPageParam: (lastPage) =>
            lastPage.hasNextPage ? lastPage.nextPage : undefined,
        initialPageParam: 1,
    });
}
