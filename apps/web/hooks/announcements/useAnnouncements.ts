import { apiInstance } from "@/lib/api";
import type { GetAnnouncementsApiResponse } from "@gloo-work-portal/api-types";
import type { Search, Sort } from "@gloo-work-portal/types/api";
import { useInfiniteQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
};

export async function getAnnouncements(params?: Params) {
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

    const url = `/announcements?${searchParams.toString()}`;
    const response = await apiInstance.get(url);
    const data = response.data as GetAnnouncementsApiResponse;

    if (!data.success) {
        throw new Error(data.message);
    }

    return data.result;
}

export function useAnnouncements(params?: Params) {
    return useInfiniteQuery({
        queryKey: ["announcements", { params }],
        queryFn: ({ pageParam }) =>
            getAnnouncements({ ...params, page: pageParam.toString() }),
        getNextPageParam: (lastPage) =>
            lastPage.hasNextPage ? lastPage.nextPage : undefined,
        initialPageParam: 1,
    });
}
