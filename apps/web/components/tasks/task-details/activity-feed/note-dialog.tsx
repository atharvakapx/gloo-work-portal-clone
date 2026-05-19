"use client";

import { RichTextEditor } from "@/components/rich-description";
import { GlassDialogContent, GlassFormSection } from "@/components/ui/glass";
import { useCreateTaskNote } from "@/hooks/task-notes/useCreateTaskNote";
import { useUpdateTaskNote } from "@/hooks/task-notes/useUpdateTaskNote";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import type { TaskNote } from "@gloo-work-portal/api-types";
import { Dialog } from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import DOMPurify from "dompurify";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";

type NoteDialogProps = {
    open: boolean;
    note: TaskNote | null;
    taskId: string;
    onClose: () => void;
};

export function NoteDialog({ open, note, taskId, onClose }: NoteDialogProps) {
    const [value, setValue] = useState(note?.content ?? "");
    const { mutateAsync: createNote, isPending: creating } =
        useCreateTaskNote();
    const { mutateAsync: updateNote, isPending: updating } =
        useUpdateTaskNote();

    const isEditing = Boolean(note);
    const isSubmitting = creating || updating;

    async function handleImageUpload(file: File): Promise<string> {
        const result = await uploadFile({
            file,
            type: UPLOAD_TYPES.EDITOR_IMAGE,
        });
        return result.readUrl!;
    }

    useEffect(() => {
        if (open) {
            setValue(note?.content ?? "");
        }
    }, [note, open]);

    const handleSubmit = async () => {
        const stripped = DOMPurify.sanitize(value, { ALLOWED_TAGS: [] }).trim();
        const hasMedia = /<img\s|<table[\s>]/i.test(value);

        if (!stripped && !hasMedia) {
            const toast = new ToastNotification("task-note-validation");
            toast.error("Add some content before saving the note.");
            return;
        }

        const toast = new ToastNotification(
            isEditing ? "update-task-note" : "create-task-note"
        );

        try {
            toast.loading(isEditing ? "Updating note" : "Creating note");

            if (isEditing && note) {
                const response = await updateNote({
                    taskId,
                    noteId: note.id,
                    content: value,
                });

                if (!response.success) {
                    throw new Error(response.message);
                }

                toast.success("Note updated!");
            } else {
                const response = await createNote({
                    taskId,
                    content: value,
                });

                if (!response.success) {
                    throw new Error(response.message);
                }

                toast.success("Note created!");
            }

            setValue("");
            onClose();
        } catch (error) {
            toast.error("Unable to save note", {
                description: getErrorMessage(error),
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            {open && (
                <GlassDialogContent
                    title={isEditing ? "Edit Note" : "Add Note"}
                    icon={<FileText className="size-5" />}
                    maxWidth="3xl"
                    onCancel={onClose}
                    onSubmit={handleSubmit}
                    submitText={isEditing ? "Save changes" : "Post note"}
                    isSubmitting={isSubmitting}
                >
                    <GlassFormSection
                        title="Compose a rich note"
                        description="Use formatting, highlights, and spacing to keep context crystal clear."
                    >
                        <RichTextEditor
                            value={value}
                            onChange={setValue}
                            enableImageUpload
                            enableTables
                            onImageUpload={handleImageUpload}
                        />
                    </GlassFormSection>
                </GlassDialogContent>
            )}
        </Dialog>
    );
}
