import { apiInstance } from "@/lib/api";
import type { UpdateTaskNoteApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTaskNoteSchema } from "@gloo-work-portal/validators/task-note";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTaskNoteSchema & { noteId: string; taskId: string };

export const updateTaskNote = async (data: Data) => {
    const response = await apiInstance.patch(
        `/tasks/${data.taskId}/notes/${data.noteId}`,
        data
    );

    return response.data as UpdateTaskNoteApiResponse;
};

export function useUpdateTaskNote() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTaskNote(data),
        mutationKey: ["task-notes", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["task-notes"] });
        },
    });
}
