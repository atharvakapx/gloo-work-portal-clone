"use client";

import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Check, ChevronDown, Loader2 } from "lucide-react";

type TaskStatusDropdownProps = {
    taskId: string;
    currentStatus: TaskStatusValue;
    onPointerDown?: (e: React.PointerEvent) => void;
};

const STATUS_COLORS: Record<TaskStatusValue, string> = {
    new: "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700",
    in_progress:
        "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:hover:bg-blue-800",
    for_review:
        "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:hover:bg-yellow-800",
    for_revision:
        "bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-900 dark:text-orange-300 dark:hover:bg-orange-800",
    on_hold:
        "bg-purple-100 text-purple-700 hover:bg-purple-200 dark:bg-purple-900 dark:text-purple-300 dark:hover:bg-purple-800",
    delayed:
        "bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800",
    closed: "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900 dark:text-green-300 dark:hover:bg-green-800",
};

export function TaskStatusDropdown({
    taskId,
    currentStatus,
    onPointerDown,
}: TaskStatusDropdownProps) {
    const { mutateAsync, isPending } = useUpdateTask();

    async function handleStatusChange(newStatus: TaskStatusValue) {
        if (newStatus === currentStatus) return;

        const toast = new ToastNotification("update-task-status");

        try {
            toast.loading("Updating status...");

            const response = await mutateAsync({
                id: taskId,
                status: newStatus,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success(`Status updated to ${Capitalize(newStatus)}`);
        } catch (error) {
            toast.error("Failed to update status", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className={cn(
                    "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                    STATUS_COLORS[currentStatus]
                )}
                onPointerDown={(e) => {
                    e.stopPropagation();
                    onPointerDown?.(e);
                }}
                disabled={isPending}
            >
                {isPending ? (
                    <Loader2 className="size-3 animate-spin" />
                ) : (
                    <>
                        {Capitalize(currentStatus.replace("_", " "))}
                        <ChevronDown className="size-3" />
                    </>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
                {Object.values(TASK_STATUS).map((status) => (
                    <DropdownMenuItem
                        key={status}
                        onClick={() => handleStatusChange(status)}
                        className={cn(
                            "flex items-center justify-between",
                            currentStatus === status && "bg-accent"
                        )}
                    >
                        <span>{Capitalize(status.replace("_", " "))}</span>
                        {currentStatus === status && (
                            <Check className="size-4" />
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
