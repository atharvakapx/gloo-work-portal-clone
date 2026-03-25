import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type TeamRuleSection = {
    id: string;
    title: string | null;
    tabTitle: string;
    slug: string;
    content: string;
    sortOrder: number;
    isPublished: boolean;
    createdBy: { id: string; name: string | null };
    updatedBy: { id: string; name: string | null } | null;
    createdAt: string;
    updatedAt: string | null;
};

export type GetAllTeamRuleSectionsApiResponse = ApiResponseSuccess<{
    sections: TeamRuleSection[];
}>;

export type GetTeamRuleSectionByIdApiResponse =
    ApiResponseSuccess<TeamRuleSection>;

export type CreateTeamRuleSectionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTeamRuleSectionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTeamRuleSectionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type ReorderTeamRuleSectionsApiResponse = ApiResponseSuccess<{
    success: boolean;
}>;
