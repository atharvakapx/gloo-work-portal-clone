import { apiInstance } from "@/lib/api";
import type { GetBlockOutDatesApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    year?: number;
};

async function getBlockOutDates(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.year) {
        searchParams.append("year", params.year.toString());
    }

    const url = `/admin/block-out-dates?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetBlockOutDatesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useBlockOutDates(params?: Params) {
    return useQuery({
        queryKey: ["block-out-dates", { params }],
        queryFn: () => getBlockOutDates(params),
    });
}
