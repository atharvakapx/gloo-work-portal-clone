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
    bHours: string | null;
    nbHours: string | null;
    user: {
        id: string;
        name: string;
    };
};

export type ProjectAccessDepartment = {
    projectId: string;
    bHours: string | null;
    nbHours: string | null;
    department: {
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
    additionalLinks?: { description: string; link: string }[] | null;
    team?: ProjectAccess[];
    teamDepartments?: ProjectAccessDepartment[];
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

// Project Time Statistics
export type MemberTimeStats = {
    userId: string;
    userName: string;
    estimated: {
        billable: number;
        nonBillable: number;
        total: number;
    };
    actual: {
        billable: number;
        nonBillable: number;
        total: number;
    };
    delta: number; // Positive = over budget, Negative = under budget
};

export type ProjectTimeStats = {
    projectTotal: {
        estimatedHours: number;
        actualHours: number;
        delta: number;
    };
    byMember: MemberTimeStats[];
};

export type GetProjectTimeStatsApiResponse =
    ApiResponseSuccess<ProjectTimeStats>;

export type DuplicateProjectApiResponse = ApiResponseSuccess<{
    id: string;
}>;
