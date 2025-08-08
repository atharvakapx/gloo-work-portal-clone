import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";

export type Project = {
    id: string;
    description: string | null;
    startDate: string;
    endDate: string | null;
    status: ProjectStatusValue;
    title: string;
    createdBy: {
        id: string;
        name: string;
    };
    client: {
        id: string;
        name: string;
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

export type UpdateProjectAccessApiResponse = ApiResponseSuccess<{
    id: string;
}>;
