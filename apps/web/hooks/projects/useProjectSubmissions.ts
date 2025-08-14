import { apiInstance } from "@/lib/api";
import type { GetAllProjectSubmissionsApiResponse } from "@gloo-work-portal/api-types";
import type { Search, Sort } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
    projectId: string;
};

export async function getAllProjectSubmissions(params: Params) {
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

    const url = `/projects/${params.projectId}/submissions?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllProjectSubmissionsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useProjectSubmissions(params: Params) {
    return useQuery({
        queryKey: ["project-submissions", { params }],
        queryFn: () => getAllProjectSubmissions(params),
        enabled: !!params.projectId,
    });
}
