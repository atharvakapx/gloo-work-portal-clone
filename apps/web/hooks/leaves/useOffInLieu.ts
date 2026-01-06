import { apiInstance } from "@/lib/api";
import type { GetOffInLieuApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    userId: string;
    year?: number;
};

async function getOffInLieu(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.year) {
        searchParams.append("year", params.year.toString());
    }

    const url = `/users/${params.userId}/leaves/off-in-lieu?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetOffInLieuApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useOffInLieu(params: Params) {
    return useQuery({
        queryKey: ["off-in-lieu", { params }],
        queryFn: () => getOffInLieu(params),
        enabled: !!params.userId,
    });
}
