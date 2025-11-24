import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import type { submissionAttachment } from "./project-submission.ts";

export type TaskSubmission = {
    id: string;
    description: string | null;
    taskId: string;
    responseDeadline: string | null;
    responseBy: {
        id: string;
        name: string;
    };
    submittedBy: {
        id: string;
        name: string;
    };
    attachment: submissionAttachment;
};

export type CreateTaskSubmissionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTaskSubmissionsApiResponse = ApiResponseSuccess<
    TaskSubmission[]
>;
