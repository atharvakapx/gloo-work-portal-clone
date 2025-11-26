import { apiInstance } from "@/lib/api";
import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Params = {
    userId: string;
    submissionId: string;
};

type Response = ApiResponseSuccess<{ id: string }>;

export async function markSubmissionAsRead(params: Params) {
    const url = `/users/${params.userId}/response-requests/${params.submissionId}/read`;

    const response = await apiInstance.patch(url);

    const responseData = response.data as Response;

    if (!responseData.success) {
        throw new Error(responseData.message);
    }

    return responseData.result;
}

export function useMarkSubmissionAsRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markSubmissionAsRead,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["pending-response-requests"],
            });
        },
    });
}
