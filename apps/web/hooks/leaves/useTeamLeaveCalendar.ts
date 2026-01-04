import { apiInstance } from "@/lib/api";
import type { GetTeamLeaveCalendarApiResponse } from "@gloo-work-portal/api-types";
import { useQuery } from "@tanstack/react-query";

type Params = {
    startDate: string;
    endDate: string;
    country?: string;
};

async function getTeamLeaveCalendar(params: Params) {
    const searchParams = new URLSearchParams();

    searchParams.append("startDate", params.startDate);
    searchParams.append("endDate", params.endDate);

    if (params.country) {
        searchParams.append("country", params.country);
    }

    const url = `/leaves/calendar?${searchParams.toString()}`;

    const response = await apiInstance.get(url);

    const responseData = response.data as GetTeamLeaveCalendarApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useTeamLeaveCalendar(params: Params) {
    return useQuery({
        queryKey: ["team-leave-calendar", { params }],
        queryFn: () => getTeamLeaveCalendar(params),
        enabled: !!params.startDate && !!params.endDate,
    });
}
