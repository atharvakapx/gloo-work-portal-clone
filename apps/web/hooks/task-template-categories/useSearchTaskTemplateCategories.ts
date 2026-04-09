import { apiInstance } from "@/lib/api";
import type { GetSearchTaskTemplateCategoriesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
};

export async function getSearchTaskTemplateCategories(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    const url = `/task-template-categories/search?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData =
        response.data as GetSearchTaskTemplateCategoriesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchTaskTemplateCategories(
    params: Params,
    enabled = true
) {
    return useQuery({
        queryKey: ["search-task-template-categories", { params }],
        queryFn: () => getSearchTaskTemplateCategories(params),
        enabled,
    });
}
