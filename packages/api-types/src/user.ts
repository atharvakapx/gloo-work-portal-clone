import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type CreateUserApiResponse = ApiResponseSuccess<{
    id: string;
}>;
