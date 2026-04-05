import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type UploadFileApiResponseType = ApiResponseSuccess<{
    id: string;
    url: string;
    readUrl?: string;
}>;
