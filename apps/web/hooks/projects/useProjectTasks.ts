import { apiInstance } from "@/lib/api";
import type { GetProjectTasksApiResponse } from "@gloo-work-portal/api-types";
import type { Filter, Search, Sort } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    search?: Search;
    sort?: Sort;
    filter?: Filter;
    projectId: string;
    noPagination?: boolean;
};

export async function getAllProjectTasks(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.noPagination) {
        // Set limit to 0 to disable pagination for kanban view
        searchParams.append("limit", "0");
    } else if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page && !params?.noPagination) {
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

    const url = `/projects/${params.projectId}/tasks?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetProjectTasksApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useProjectTasks(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["project-tasks", { params }],
        queryFn: () => getAllProjectTasks(params),
        enabled,
    });
}
