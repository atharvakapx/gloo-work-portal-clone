import { apiInstance } from "@/lib/api";
import type { GetSearchUsersApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    q: string;
    includeSelf?: boolean;
};

export async function getSearchUsers(params: Params) {
    const searchParams = new URLSearchParams();

    if (params?.q) {
        searchParams.append("q", params.q);
    }

    if (params?.includeSelf) {
        searchParams.append("includeSelf", "true");
    }

    const url = `/users/search?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetSearchUsersApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useSearchUsers(params: Params, enabled = true) {
    return useQuery({
        queryKey: ["search-users", { params }],
        queryFn: () => getSearchUsers(params),
        enabled,
    });
}
