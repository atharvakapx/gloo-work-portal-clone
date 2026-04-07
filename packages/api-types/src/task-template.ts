import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

type TaskTemplateAssignee = {
    id: string;
    name: string;
};

export type TaskTemplateSubtask = {
    id: string;
    title: string;
    description: string | null;
    estimatedHours: string | null;
    additionalLinks: { description: string; link: string }[] | null;
    parentTaskId: string;
    parentTaskName: string;
    assignees: { id: string; name: string }[];
};

export type TaskTemplate = {
    id: string;
    name: string;
    description: string | null;
    estimatedHours: string | null;
    additionalLinks: { description: string; link: string }[] | null;
    parentTemplateId: string | null;
    categoryId: string;
    category: {
        id: string;
        name: string;
    };
    clientId: string | null;
    client: {
        id: string;
        name: string | null;
    } | null;
    createdAt: Date;
    subtemplateCount?: number;
    assignees?: TaskTemplateAssignee[];
    subtemplates?: TaskTemplate[];
    subtasks?: TaskTemplateSubtask[];
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreateTaskTemplateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTaskTemplateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTaskTemplateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTaskTemplateByIdApiResponse = ApiResponseSuccess<TaskTemplate>;

export type GetAllTaskTemplatesApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        taskTemplates: TaskTemplate[];
    }
>;

export type SearchTaskTemplateResult = {
    id: string;
    name: string;
    categoryName: string;
};

export type GetSearchTaskTemplatesApiResponse = ApiResponseSuccess<
    SearchTaskTemplateResult[]
>;
