import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    LeadPriorityValue,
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

export type Lead = {
    id: string;
    companyName: string;
    companyUrl: string | null;
    confidence: 25 | 50 | 75 | 100;
    contactName: string;
    contactEmail: string | null;
    estimatedCloseDate: string;
    estimatedValue: string;
    estimatedCost: string;
    priority: LeadPriorityValue;
    status: LeadStatusValue;
    type: LeadTypeValue;
    file: leadFile;

    createdBy: {
        id: string;
        name: string;
    };

    owner: {
        id: string;
        name: string;
    };
};

export type CreateLeadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateLeadApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllLeadsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        leads: Lead[];
    }
>;

export type GetLeadByIdApiResponse = ApiResponseSuccess<Lead>;
