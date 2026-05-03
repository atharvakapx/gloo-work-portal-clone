import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type SearchUserResult = {
    id: string;
    name: string;
    email?: string;
};

export type GetSearchUsersApiResponse = ApiResponseSuccess<SearchUserResult[]>;
