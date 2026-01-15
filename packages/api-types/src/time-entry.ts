import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    TimeEntryCategoryValue,
    TimeEntryStatusValue,
    TimeEntryTypeValue,
} from "@gloo-work-portal/types/db";
import type { CalendarBusyTime } from "./calendar.ts";

export type TimeEntry = {
    id: string;
    title: string;
    allDay: boolean;
    category: TimeEntryCategoryValue;
    date: string;
    startTime: string | null; // Nullable for unscheduled entries
    endTime: string | null; // Nullable for unscheduled entries
    durationInHours: string;
    description: string | null;
    notes: string[];
    additionalLinks: { description: string; link: string }[] | null;
    isHighPriority: boolean;
    isUnscheduled: boolean; // True for tasks without specific time slots
    status: TimeEntryStatusValue;
    timezone: string;
    type: TimeEntryTypeValue;
    createdBy: {
        id: string;
        name: string;
    };
    user: {
        id: string;
        name: string;
    };
    project: {
        id: string;
        title: string;
    } | null;
    client: {
        id: string;
        name: string | null;
    } | null;
    task: {
        id: string;
        title: string;
        dueDate: string | null;
    } | null;
    lead: {
        id: string;
        projectName: string | null;
        companyName: string;
    } | null;
};

export type CreateTimeEntryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTimeEntryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTimeEntryApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllTimeEntriesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        entries: TimeEntry[];
        calendarBusySlots: CalendarBusyTime[];
    }
>;
