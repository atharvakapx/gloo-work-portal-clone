import { apiInstance } from "@/lib/api";
import type { GetCompanyLeaveSummaryApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    year?: number;
};

async function getCompanyLeaveSummary(params: Params) {
    const searchParams = new URLSearchParams();

    if (params.year) {
        searchParams.append("year", params.year.toString());
    }

    const url = `/admin/leaves/company-summary?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetCompanyLeaveSummaryApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCompanyLeaveSummary(params: Params = {}) {
    return useQuery({
        queryKey: ["company-leave-summary", { params }],
        queryFn: () => getCompanyLeaveSummary(params),
    });
}
