import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";

export type TaskLog = {
    id: string;
    statusFrom: TaskStatusValue;
    statusTo: TaskStatusValue;
    createdAt: Date;
    changedBy: {
        id: string;
        name: string;
    };
};

export type GetTaskLogsApiResponse = ApiResponseSuccess<{
    logs: TaskLog[];
}>;
