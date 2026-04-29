import { apiInstance } from "@/lib/api";
import type {
    GetTimeManagerAdminUsersApiResponse,
    TimeManagerAdminUser,
} from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";

async function fetchTimeManagerAdminUsers(): Promise<TimeManagerAdminUser[]> {
    try {
        const response = await apiInstance.get("/admin/time-manager/users");
        const data = response.data as GetTimeManagerAdminUsersApiResponse;

        if (!data.success) {
            throw new Error(data.message);
        }

        return data.result.users;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 403) {
            return [];
        }
        console.error(
            "[useTimeManagerAdminUsers] Failed to load admin users",
            error
        );
        throw error;
    }
}

export function useTimeManagerAdminUsers(sessionUserId: string | undefined) {
    return useQuery({
        queryKey: ["admin", "time-manager", "users", sessionUserId],
        queryFn: fetchTimeManagerAdminUsers,
        enabled: !!sessionUserId,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}
