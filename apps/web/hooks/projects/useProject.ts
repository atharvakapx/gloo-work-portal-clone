import { apiInstance } from "@/lib/api";
import type { GetProjectByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getProject(projectId: string) {
    const response = await apiInstance.get(`/projects/${projectId}`);

    const responseData = response.data as GetProjectByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useProject(projectId: string, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: ["projects", { projectId }],
        queryFn: () => getProject(projectId),
        enabled: options?.enabled ?? true,
    });
}
