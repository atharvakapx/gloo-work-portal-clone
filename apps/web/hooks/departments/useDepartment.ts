import { apiInstance } from "@/lib/api";
import type { GetDepartmentByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getDepartmentById(id: string) {
    const url = `/departments?${id}}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetDepartmentByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useDepartment(id: string) {
    return useQuery({
        queryKey: ["departments", { id }],
        queryFn: () => getDepartmentById(id),
    });
}
