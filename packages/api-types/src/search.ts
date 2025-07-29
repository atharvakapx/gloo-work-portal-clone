import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type SearchUserResult = {
    id: string;
    name: string;
    imageUrl: string | null;
};

export type GetSearchUsersApiResponse = ApiResponseSuccess<SearchUserResult[]>;
