import { apiInstance } from "@/lib/api";
import type { GetTeamDirectoryUserByIdApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

export async function getTeamDirectoryUser(userId?: string) {
    const response = await apiInstance.get(`/team-directory/users/${userId}`);

    const responseData = response.data as GetTeamDirectoryUserByIdApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTeamDirectoryUser(userId: string, enabled = true) {
    return useQuery({
        queryKey: ["team-directory-users", { userId }],
        queryFn: () => getTeamDirectoryUser(userId),
        enabled: enabled && !!userId,
    });
}
