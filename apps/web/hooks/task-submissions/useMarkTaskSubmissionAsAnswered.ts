import { apiInstance } from "@/lib/api";
import type { MarkTaskSubmissionAsAnsweredApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Params = {
    taskId: string;
    submissionId: string;
};

export async function markTaskSubmissionAsAnswered(params: Params) {
    const url = `/tasks/${params.taskId}/submissions/${params.submissionId}/answer`;

    const response = await apiInstance.patch(url);

    const responseData =
        response.data as MarkTaskSubmissionAsAnsweredApiResponse;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useMarkTaskSubmissionAsAnswered() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markTaskSubmissionAsAnswered,
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: [
                    "task-submissions",
                    { params: { taskId: variables.taskId } },
                ],
            });
            queryClient.invalidateQueries({
                queryKey: ["pending-response-requests"],
            });
        },
    });
}
