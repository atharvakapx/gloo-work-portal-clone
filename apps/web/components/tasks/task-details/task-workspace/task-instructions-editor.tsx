"use client";

import { RichDescription } from "@/components/rich-description";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { uploadFile } from "@/hooks/uploads/useUploadFile";
import { useSession } from "@/lib/auth";
import type { Project, Task } from "@gloo-work-portal/api-types";
import {
    PROJECT_ACCESS_TYPES,
    UPLOAD_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { useMemo } from "react";

type TaskInstructionsEditorProps = {
    task: Task;
    project: Project;
};

export function TaskInstructionsEditor({
    task,
    project,
}: TaskInstructionsEditorProps) {
    const { data: session } = useSession();
    const { mutateAsync } = useUpdateTask();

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
            return (
                task.assignees?.some(
                    (assignee) => assignee.id === session?.user.id
                ) ?? false
            );
        }

        return false;
    }, [project.team, session?.user.id, session?.user.type, task.assignees]);

    return (
        <RichDescription
            title={<h2 className="text-lg font-semibold">Task Description</h2>}
            value={task.description}
            canEdit={canEdit}
            enableImageUpload
            enableTables
            onImageUpload={handleImageUpload}
            onSave={async (html) => {
                const toast = new ToastNotification("update-task");
                toast.loading("Updating task");
                const response = await mutateAsync({
                    id: task.id,
                    description: html,
                });
                if (!response.success) throw new Error(response.message);
                toast.success("Task updated successfully!");
            }}
        />
    );
}
