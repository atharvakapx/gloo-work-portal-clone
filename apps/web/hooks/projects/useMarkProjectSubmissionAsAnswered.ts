import { apiInstance } from "@/lib/api";
import type { MarkProjectSubmissionAsAnsweredApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Params = {
    projectId: string;
    submissionId: string;
};

export async function markProjectSubmissionAsAnswered(params: Params) {
    const url = `/projects/${params.projectId}/submissions/${params.submissionId}/answer`;

    const response = await apiInstance.patch(url);

    const responseData =
        response.data as MarkProjectSubmissionAsAnsweredApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useMarkProjectSubmissionAsAnswered() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markProjectSubmissionAsAnswered,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["project-submissions"],
            });
            queryClient.invalidateQueries({
                queryKey: ["pending-response-requests"],
            });
        },
    });
}
