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
    description: string;
    projectId: string;
    responseDeadline: string;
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

export type CreateProjectSubmissionApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetAllProjectSubmissionsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        submissions: ProjectSubmission[];
    }
>;
