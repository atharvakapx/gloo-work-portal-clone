import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { ClientTypeValue } from "@gloo-work-portal/types/db";

export type Project = {
    id: string;
    type: ClientTypeValue;
    phone: string | null;
    description: string | null;
    email: string | null;
    name: string;
    address: string | null;
    isActive: boolean;
    notes: string | null;
    website: string | null;
    createdBy: {
        id: string;
        name: string | null;
    };
};

export type CreateProjectApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateProjectApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllProjectsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        projects: Project[];
    }
>;
export type GetProjectByIdApiResponse = ApiResponseSuccess<Project>;
