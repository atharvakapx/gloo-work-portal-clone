import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type Lead = {};
//     id: string;
//     description: string | null;
//     startDate: string;
//     endDate: string | null;
//     status: ProjectStatusValue;
//     title: string;
//     createdBy: {
//         id: string;
//         name: string;
//     };
//     client: {
//         id: string;
//         name: string;
//     };
//     team?: ProjectAccess[];
// };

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
