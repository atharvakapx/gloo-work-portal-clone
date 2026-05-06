import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

type TaskTemplateAssignee = {
    id: string;
    name: string;
};

export type TemplateSubtask = {
    id: string;
    title: string;
    description: string | null;
    isUrgent: boolean;
    isBillable: boolean;
    startDate: string | null;
    dueDate: string | null;
    startTime: string | null;
    endTime: string | null;
    estimatedHours: string | null;
    additionalLinks: { description: string; link: string }[] | null;
    sortOrder: number;
    assignees: TaskTemplateAssignee[];
};

export type CreateTemplateSubtaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTemplateSubtaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTemplateSubtaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type ReorderTemplateSubtasksApiResponse = ApiResponseSuccess<{
    success: boolean;
}>;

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
    assignees?: TaskTemplateAssignee[];
    subtasks?: TemplateSubtask[];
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
