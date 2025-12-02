import { apiInstance } from "@/lib/api";
import type { DeleteTaskNoteApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = {
    noteId: string;
    taskId: string;
};

export const deleteTaskNote = async (data: Data) => {
    const response = await apiInstance.delete(
        `/tasks/${data.taskId}/notes/${data.noteId}`
    );

    return response.data as DeleteTaskNoteApiResponse;
};

export function useDeleteTaskNote() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => deleteTaskNote(data),
        mutationKey: ["task-notes", { type: "delete" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["task-notes"] });
        },
    });
}
