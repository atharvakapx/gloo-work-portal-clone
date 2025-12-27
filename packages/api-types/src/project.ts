import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    ProjectAccessTypeValue,
    ProjectStatusValue,
    ProjectTypeValue,
} from "@gloo-work-portal/types/db";
import type { ProjectInvoice } from "./project-invoice.ts";
import type { Task } from "./task.ts";

export type SearchProjectResult = {
    id: string;
    title: string;
};

export type ProjectAccess = {
    projectId: string;
    accessType: ProjectAccessTypeValue;
    sHours: string | null;
    nsHours: string | null;
    user: {
        id: string;
        name: string;
    };
};

export type Project = {
    id: string;
    description: string | null;
    startDate: string;
    endDate: string | null;
    status: ProjectStatusValue;
    type: ProjectTypeValue;
    title: string;
    createdBy: {
        id: string;
        name: string;
    };
    client: {
        id: string;
        name: string | null;
    };
    team?: ProjectAccess[];
    invoices?: ProjectInvoice[];
};

export type CreateProjectApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateProjectApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteProjectApiResponse = ApiResponseSuccess<{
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

export type GetSearchProjectsApiResponse = ApiResponseSuccess<
    SearchProjectResult[]
>;

export type GetProjectTasksApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        tasks: Task[];
    }
>;
