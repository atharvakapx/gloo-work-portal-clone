import { apiInstance } from "@/lib/api";
import type { GetSearchTaskTemplatesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
};

export async function getSearchTaskTemplates(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    const url = `/task-templates/search?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetSearchTaskTemplatesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchTaskTemplates(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-task-templates", { params }],
        queryFn: () => getSearchTaskTemplates(params),
        enabled,
    });
}
