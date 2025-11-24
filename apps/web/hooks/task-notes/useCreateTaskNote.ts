import { apiInstance } from "@/lib/api";
import type { CreateTaskNoteApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTaskNoteSchema } from "@gloo-work-portal/validators/task-note";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTaskNoteSchema & { taskId: string };

export const createTaskNote = async (data: Data) => {
    const response = await apiInstance.post(
        `/tasks/${data.taskId}/notes`,
        data
    );

    return response.data as CreateTaskNoteApiResponse;
};

export function useCreateTaskNote() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTaskNote(data),
        mutationKey: ["task-notes", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["task-notes"] });
        },
    });
}
