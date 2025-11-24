import { apiInstance } from "@/lib/api";
import type { CreateTaskSubmissionApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTaskNoteSchema } from "@gloo-work-portal/validators/task-note";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTaskNoteSchema & { taskId: string };

export const createTaskSubmission = async (data: Data) => {
    const response = await apiInstance.post(
        `/tasks/${data.taskId}/submissions`,
        data
    );

    return response.data as CreateTaskSubmissionApiResponse;
};

export function useCreateTaskSubmission() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTaskSubmission(data),
        mutationKey: ["task-submissions", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["task-submissions"],
            });
        },
    });
}
