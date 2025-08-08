import { apiInstance } from "@/lib/api";
import type { CreateProjectSubmissionApiResponse } from "@gloo-work-portal/api-types";
import type { CreateProjectSubmissionSchema } from "@gloo-work-portal/validators/project-submission";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateProjectSubmissionSchema & { projectId: string };

export const createProjectSubmission = async (data: Data) => {
    const response = await apiInstance.post(
        `/projects/${data.projectId}/submissions`,
        data
    );

    return response.data as CreateProjectSubmissionApiResponse;
};

export const useCreateProjectSubmission = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createProjectSubmission(data),
        mutationKey: ["project-submissions", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["project-submissions"],
            });
        },
    });
};
