import type {
    BILLING_STATUS,
    CAMPAIGN_STATUS,
} from "@gloo-work-portal/constants/db";
import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    BillingStatusValue,
    CampaignLogTypeValue,
    CampaignStatusValue,
    PoofProfitTypeValue,
} from "@gloo-work-portal/types/db";

export type campaignFile =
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

export type CampaignLog = {
    id: string;
    type: CampaignLogTypeValue;
    statusFrom: CampaignStatusValue | null;
    statusTo: CampaignStatusValue | null;
    spentAmountFrom: string | null;
    spentAmountTo: string | null;
    createdAt: Date;
    changedBy: {
        id: string;
        name: string;
    };
};

export type Campaign = {
    id: string;
    createdBy: {
        id: string;
        name: string;
    } | null;
    billedAmount: string | null;
    billingStatus: BillingStatusValue;
    endDate: string;
    poofProfitAmount: string;
    poofProfitType: PoofProfitTypeValue;
    spentAmount: string;
    startDate: string;
    status: CampaignStatusValue;
    project: {
        id: string;
        title: string;
    };
    client: {
        id: string;
        name: string | null;
    };
    file: campaignFile;
    additionalLinks: { description: string; link: string }[] | null;
    logs?: CampaignLog[];
};

export type CreateCampaignApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateCampaignApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllCampaignsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        campaigns: Campaign[];
    }
>;

export type GetCampaignByIdApiResponse = ApiResponseSuccess<Campaign>;

export type DeleteCampaignApiResponse = ApiResponseSuccess<{ id: string }>;

export type GetCampaignStatsApiResponse = ApiResponseSuccess<{
    totalCampaigns: number;
    totalPaidMediaLiability: string;
    totalPaidMediaRevenue: string;
    totalPoofValue: string;
    byStatus: {
        [K in (typeof CAMPAIGN_STATUS)[keyof typeof CAMPAIGN_STATUS]]: {
            totalCount: number;
            percent: string;
        };
    };
    billingStatus: {
        [K in (typeof BILLING_STATUS)[keyof typeof BILLING_STATUS]]: string;
    };
}>;
