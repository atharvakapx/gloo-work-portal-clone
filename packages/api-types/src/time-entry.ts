import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type TimeEntry = {
    id: string;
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
        enteries: TimeEntry[];
    }
>;
