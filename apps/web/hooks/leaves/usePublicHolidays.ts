import { apiInstance } from "@/lib/api";
import type { GetPublicHolidaysApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    year?: number;
    country?: string;
};

async function getPublicHolidays(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.year) {
        searchParams.append("year", params.year.toString());
    }

    if (params?.country) {
        searchParams.append("country", params.country);
    }

    const url = `/admin/public-holidays?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetPublicHolidaysApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function usePublicHolidays(params?: Params) {
    return useQuery({
        queryKey: ["public-holidays", { params }],
        queryFn: () => getPublicHolidays(params),
    });
}
