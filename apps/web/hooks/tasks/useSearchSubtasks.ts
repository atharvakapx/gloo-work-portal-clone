import { apiInstance } from "@/lib/api";
import type { GetSearchSubtasksApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
};

export async function getSearchSubtasks(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    const url = `/tasks/subtasks/search?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetSearchSubtasksApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchSubtasks(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-subtasks", { params }],
        queryFn: () => getSearchSubtasks(params),
        enabled,
    });
}
