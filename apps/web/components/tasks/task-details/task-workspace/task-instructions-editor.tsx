"use client";

import { TextEditor } from "@/components/text-editor/text-editor";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import type { Task } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import type { UpdateTaskSchema } from "@gloo-work-portal/validators/task";
import DOMPurify from "dompurify";
import { useState } from "react";

type TaskInstructionsEditorProps = {
    task: Task;
};

export function TaskInstructionsEditor({ task }: TaskInstructionsEditorProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [description, setDescription] = useState(task.description || "");
    const { mutateAsync, isPending } = useUpdateTask();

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
                <h2 className="text-lg font-semibold">Task Instructions</h2>

                {!isEditing ? (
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
                )}
            </div>

            <div className="rounded-lg border">
                <div className="p-4">
                    {isEditing ? (
                        <TextEditor
                            value={description}
                            onChange={setDescription}
                        />
                    ) : (
                        <div
                            className="prose prose-sm min-h-[100px] max-w-none"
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
