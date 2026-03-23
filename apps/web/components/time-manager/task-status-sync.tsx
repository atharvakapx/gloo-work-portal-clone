"use client";

import { useTask } from "@/hooks/tasks/useTask";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";
import { Label } from "@gloo-work-portal/ui/components/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { useState } from "react";

type TaskStatusSyncProps = {
    taskId: string;
};

export function TaskStatusSync({ taskId }: TaskStatusSyncProps) {
    const { data: task } = useTask(taskId);
    const { mutateAsync: updateTask } = useUpdateTask();
    const [isUpdating, setIsUpdating] = useState(false);

    if (!task) return null;

    async function handleStatusChange(newStatus: string) {
        const toast = new ToastNotification("update-task-status");
        try {
            setIsUpdating(true);
            toast.loading("Updating task status...");
            const response = await updateTask({
                id: taskId,
                status: newStatus as TaskStatusValue,
            });
            if (!response.success) {
                throw new Error(response.message);
            }
            toast.success("Task status updated!");
        } catch (error) {
            toast.error("Failed to update task status", {
                description: getErrorMessage(error),
            });
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <div className="flex w-full flex-col gap-2">
            <Label>Task Status</Label>
            <Select
                value={task.status}
                onValueChange={handleStatusChange}
                disabled={isUpdating}
            >
                <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select task status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {Object.values(TASK_STATUS).map((val) => (
                            <SelectItem key={val} value={val}>
                                {Capitalize(val)}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </div>
    );
}
