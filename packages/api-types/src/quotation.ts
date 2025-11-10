import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type Quotation = {
    id: string;

    createdBy: {
        id: string;
        name: string;
    };
    client: {
        id: string;
        name: string | null;
    };
    project: {
        id: string;
        title: string | null;
    };
};

export type CreateQuotationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetQuotationByIdApiResponse = ApiResponseSuccess<Quotation>;
