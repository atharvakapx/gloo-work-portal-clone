import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import type {
    ProjectSubmission,
    submissionAttachment,
} from "./project-submission.ts";

export type TaskSubmission = {
    id: string;
    description: string | null;
    taskId: string;
    responseDeadline: string | null;
    additionalLinks: { description: string; link: string }[] | null;
    responseBy: {
        id: string;
        name: string;
    } | null;
    submittedBy: {
        id: string;
        name: string;
    };
    attachment: submissionAttachment;
    isRead: boolean;
    isAnswered: boolean;
};

export type CreateTaskSubmissionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTaskSubmissionsApiResponse = ApiResponseSuccess<
    TaskSubmission[]
>;

export type PendingResponseRequest =
    | (TaskSubmission & {
          source: "task";
          task: { title: string; projectId: string };
      })
    | (Omit<ProjectSubmission, "projectId"> & {
          source: "project";
          project: { title: string; id: string };
      });

export type GetPendingResponseRequestsApiResponse = ApiResponseSuccess<
    PendingResponseRequest[]
>;

export type MarkTaskSubmissionAsAnsweredApiResponse = ApiResponseSuccess<{
    id: string;
    isAnswered: boolean;
}>;
