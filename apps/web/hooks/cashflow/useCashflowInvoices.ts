import { apiInstance } from "@/lib/api";
import type { GetAllCashflowInvoicesApiResponse } from "@gloo-work-portal/api-types";
import type { Sort } from "@gloo-work-portal/types/api";
import { useQuery } from "@tanstack/react-query";

type Params = {
    limit?: string;
    page?: string;
    sort?: Sort;
    status?: string;
};

export async function getAllCashflowInvoices(params?: Params) {
    const searchParams = new URLSearchParams();

    if (params?.limit) {
        searchParams.append("limit", params.limit);
    }

    if (params?.page) {
        searchParams.append("page", params.page);
    }

    if (params?.sort?.by && params.sort?.value) {
        searchParams.append("sort.by", params.sort.by);
        searchParams.append("sort.value", params.sort.value);
    }

    if (params?.status) {
        searchParams.append("status", params.status);
    }

    const url = `/cashflow/invoices?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetAllCashflowInvoicesApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useCashflowInvoices(params?: Params) {
    return useQuery({
        queryKey: ["cashflow-invoices", { params }],
        queryFn: () => getAllCashflowInvoices(params),
    });
}
