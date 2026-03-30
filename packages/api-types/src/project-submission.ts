import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";

export type submissionAttachment =
    | {
          id: string;
          key: string;
          isPublic: boolean;
          url: string;
      }
    | {
          id: string | null;
          key: string | null;
          isPublic: boolean | null;
          url: null;
      };

export type ProjectSubmission = {
    id: string;
    description: string | null;
    projectId: string;
    responseDeadline: string | null;
    additionalLinks: { description: string; link: string }[] | null;
    responseBy: {
        id: string;
        name: string;
    };
    submittedBy: {
        id: string;
        name: string;
    };
    attachment: submissionAttachment;
    isRead: boolean;
    isAnswered: boolean;
};

export type CreateProjectSubmissionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllProjectSubmissionsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        submissions: ProjectSubmission[];
    }
>;

export type MarkProjectSubmissionAsAnsweredApiResponse = ApiResponseSuccess<{
    id: string;
    isAnswered: boolean;
}>;
