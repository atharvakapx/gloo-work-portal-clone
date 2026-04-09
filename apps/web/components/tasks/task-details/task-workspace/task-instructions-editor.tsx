"use client";

import { TextEditor } from "@/components/text-editor/text-editor";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { useSession } from "@/lib/auth";
import type { Project, Task } from "@gloo-work-portal/api-types";
import {
    PROJECT_ACCESS_TYPES,
    UPLOAD_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { UpdateTaskSchema } from "@gloo-work-portal/validators/task";
import DOMPurify from "dompurify";
import { useMemo, useState } from "react";

type TaskInstructionsEditorProps = {
    task: Task;
    project: Project;
};

export function TaskInstructionsEditor({
    task,
    project,
}: TaskInstructionsEditorProps) {
    const { data: session } = useSession();
    const [isEditing, setIsEditing] = useState(false);
    const [description, setDescription] = useState(task.description || "");
    const { mutateAsync, isPending } = useUpdateTask();

    async function handleImageUpload(file: File): Promise<string> {
        const result = await uploadFile({
            file,
            type: UPLOAD_TYPES.EDITOR_IMAGE,
        });
        return result.readUrl!;
    }

    const canEdit = useMemo(() => {
        // Admin users can always edit
        if (session?.user.type === USER_TYPES.ADMIN) return true;

        // Check user's project access type
        const userProjectAccess = project.team?.find(
            (member) => member.user.id === session?.user.id
        );
        const accessType = userProjectAccess?.accessType;

        // External users cannot edit
        if (accessType === PROJECT_ACCESS_TYPES.EXTERNAL) return false;

        // Managers can edit all tasks
        if (accessType === PROJECT_ACCESS_TYPES.MANAGER) return true;

        // Team members can only edit tasks assigned to them
        if (accessType === PROJECT_ACCESS_TYPES.TEAM) {
            const isAssignedToTask = task.assignees?.some(
                (assignee) => assignee.id === session?.user.id
            );
            return isAssignedToTask;
        }

        return false;
    }, [project.team, session?.user.id, session?.user.type, task.assignees]);

    async function onSubmit() {
        const toast = new ToastNotification("update-task");

        try {
            const payload: Partial<UpdateTaskSchema> & { id: string } = {
                id: task.id,
                description,
            };

            toast.loading("Updating task");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Task updated successfully!");
            setIsEditing(false);
        } catch (error) {
            toast.error("Failed to update task", {
                description: getErrorMessage(error),
            });

            setDescription(task.description || "");
        }
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Task Description</h2>

                {canEdit &&
                    (!isEditing ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsEditing(true)}
                        >
                            Edit
                        </Button>
                    ) : (
                        <Button
                            variant="default"
                            size="sm"
                            isLoading={isPending}
                            onClick={onSubmit}
                        >
                            Save
                        </Button>
                    ))}
            </div>

            <div className="rounded-lg border">
                <div className="p-4">
                    {isEditing ? (
                        <TextEditor
                            value={description}
                            onChange={setDescription}
                            onImageUpload={handleImageUpload}
                        />
                    ) : (
                        <div
                            className="tiptap prose prose-sm dark:prose-invert min-h-[100px] max-w-none [&_li]:mb-1 [&_ol]:ml-4 [&_ol]:list-decimal [&_p]:mb-2 [&_ul]:ml-4 [&_ul]:list-disc"
                            dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(description),
                            }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
