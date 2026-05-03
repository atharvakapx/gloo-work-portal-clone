import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";

type Assignee = {
    id: string;
    name: string;
    email?: string;
};

export type Task = {
    id: string;
    title: string;
    description: string | null;
    startDate: string;
    dueDate: string | null;
    status: TaskStatusValue;
    isUrgent: boolean | null;
    isBillable: boolean;
    additionalLinks: { description: string; link: string }[] | null;
    parentTaskId: string | null;
    projectId: string;
    createdAt: Date;
    subtaskCount?: number;
    totalTimeMinutes?: number | null;

    // Scheduling fields for time manager integration
    startTime: string | null;
    endTime: string | null;
    estimatedHours: string | null;

    assignees?: Assignee[];
    createdBy: {
        id: string;
        name: string;
    };

    subtasks?: Task[];
};

export type CreateTaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateTaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTaskByIdApiResponse = ApiResponseSuccess<Task>;

export type DuplicateTaskApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type SearchSubtaskResult = {
    id: string;
    name: string;
    parentTaskId: string;
    parentTaskName: string;
};

export type GetSearchSubtasksApiResponse = ApiResponseSuccess<
    SearchSubtaskResult[]
>;
