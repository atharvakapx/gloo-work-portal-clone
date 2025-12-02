import { apiInstance } from "@/lib/api";
import type { GetAllProjectsApiResponse } from "@gloo-work-portal/api-types";
import type { Filter, Search, Sort } from "@gloo-work-portal/types/api";
import { useInfiniteQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    userId: string;
    search?: Search;
    sort?: Sort;
    filter?: Filter;
};

export async function getUserProjects(params: Params) {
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

    if (params?.filter) {
        searchParams.append("filter", JSON.stringify(params.filter));
    }

    const url = `/users/${params.userId}/projects?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllProjectsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useUserProjects(params: Params) {
    return useInfiniteQuery({
        queryKey: ["user-projects", { params }],
        queryFn: ({ pageParam }) =>
            getUserProjects({ ...params, page: pageParam.toString() }),
        getNextPageParam: (lastPage) =>
            lastPage.hasNextPage ? lastPage.nextPage : undefined,
        enabled: !!params.userId,
        initialPageParam: 1,
    });
}
