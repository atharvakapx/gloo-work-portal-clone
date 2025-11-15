import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { QuotationPricingTypeValue } from "@gloo-work-portal/types/db";

export type Quotation = {
    id: string;
    pricingType: QuotationPricingTypeValue;
    totalCost: string | null;
    totalExternalCosts: string | null;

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

    services?: { id: string; name: string }[];
};

export type CreateQuotationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetQuotationByIdApiResponse = ApiResponseSuccess<Quotation>;

export type GetAllQuotationsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        quotations: Quotation[];
    }
>;
