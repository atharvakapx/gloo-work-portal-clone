import type {
    LEAD_CLASSIFICATION,
    LEAD_STATUS,
    LEAD_TYPE,
} from "@gloo-work-portal/constants/db";
import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    LeadClassificationValue,
    LeadStatusValue,
    LeadTypeValue,
} from "@gloo-work-portal/types/db";

export type leadFile =
    | {
          id: string;
          key: string;
          isPublic: boolean;
          url: string;
      }
    | {
          id: string | null;
          key: string | null;
          isPublic: boolean | null;
          url: null;
      };

export type LeadLog = {
    id: string;
    statusFrom: LeadStatusValue;
    statusTo: LeadStatusValue;
    createdAt: Date;
    changedBy: {
        id: string;
        name: string;
    };
};

export type Lead = {
    id: string;
    companyName: string;
    projectName: string | null;
    companyUrl: string | null;
    confidence: 25 | 50 | 75 | 100;
    contactName: string;
    contactEmail: string | null;
    estimatedCloseDate: string;
    wonAt: Date | null;
    createdAt: Date;
    estimatedValue: string | null;
    estimatedCost: string | null;
    classification: LeadClassificationValue;
    status: LeadStatusValue;
    type: LeadTypeValue;
    file: leadFile;
    additionalLinks: { description: string; link: string }[] | null;

    createdBy: {
        id: string;
        name: string;
    };
    owner: {
        id: string;
        name: string;
    };

    logs?: LeadLog[];
};

export type CreateLeadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateLeadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteLeadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllLeadsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        leads: Lead[];
    }
>;

export type GetArchivedLeadsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        leads: Lead[];
    }
>;

export type GetLeadByIdApiResponse = ApiResponseSuccess<Lead>;

export type GetLeadAnalyticsApiResponse = ApiResponseSuccess<{
    totalActiveLeads: number;
    avgLeadValue: string; // string with 2 decimals
    totalLeadsValue: string; // weighted by confidence
    byStatus: {
        [K in (typeof LEAD_STATUS)[keyof typeof LEAD_STATUS]]: {
            totalCount: number;
            percent: string; // "12.50"
        };
    };
    classification: {
        [K in (typeof LEAD_CLASSIFICATION)[keyof typeof LEAD_CLASSIFICATION]]: number;
    };
    types: {
        [K in (typeof LEAD_TYPE)[keyof typeof LEAD_TYPE]]: string;
    };
    totalProjectIncome: string;
    totalRetainerIncome: string;
    avgCloseRate: number;
}>;
