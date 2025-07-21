import { apiInstance } from "@/lib/api";
import type { GetAllPasswordsApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
};

export async function getAllPasswords(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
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
    return useQuery({
        queryKey: ["passwords", { params }],
        queryFn: () => getAllPasswords(params),
    });
}
