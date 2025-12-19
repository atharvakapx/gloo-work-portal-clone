import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    QuotationPricingTypeValue,
    QuotationStatusValue,
} from "@gloo-work-portal/types/db";
import type { Client } from "./client.ts";
import type { Project } from "./project.ts";
import type { Service } from "./service.ts";

export type Quotation = {
    id: string;
    pricingType: QuotationPricingTypeValue;
    totalCost: string | null;
    totalExternalCosts: string | null;
    externalCost: string | null;
    agencyMarginPercentage: string | null;
    status: QuotationStatusValue;

    createdBy: {
        id: string;
        name: string;
    };
    client: Pick<
        Client,
        | "id"
        | "organizationName"
        | "address"
        | "phone"
        | "website"
        | "clientContacts"
    >;
    project: Pick<
        Project,
        "id" | "title" | "description" | "startDate" | "endDate" | "status"
    >;

    services?: Pick<
        Service,
        | "id"
        | "name"
        | "description"
        | "baseCost"
        | "agencyCost"
        | "suggestedCost"
    >[];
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

export type UpdateQuotationApiResponse = ApiResponseSuccess<{
    id: string;
}>;
