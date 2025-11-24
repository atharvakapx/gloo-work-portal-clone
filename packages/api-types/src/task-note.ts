import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type TaskNote = {
    id: string;
    taskId: string;
    content: string;
    createdAt: Date;
    updatedAt: Date | null;
    createdBy: {
        id: string;
        name: string;
    };
};

export type CreateTaskNoteApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTaskNotesApiResponse = ApiResponseSuccess<TaskNote[]>;

export type UpdateTaskNoteApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteTaskNoteApiResponse = ApiResponseSuccess<{
    id: string;
}>;
