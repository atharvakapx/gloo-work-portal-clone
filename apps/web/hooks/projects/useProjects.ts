import { apiInstance } from "@/lib/api";
import type { GetAllProjectsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
};

export async function getAllProjects(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    const url = `/projects?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllProjectsApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useProjects(params?: Params) {
    return useQuery({
        queryKey: ["projects", { params }],
        queryFn: () => getAllProjects(params),
    });
}
