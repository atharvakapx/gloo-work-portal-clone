"use client";

import { useDeleteTask } from "@/hooks/tasks/useDeleteTask";
import type { Task } from "@gloo-work-portal/api-types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { UpdateTask } from "./update-task";

type TaskActionCellProps = {
    task: Task;
    canEdit?: boolean;
    canDelete?: boolean;
};

export function TaskActionCell({
    task,
    canEdit = true,
    canDelete = false,
}: TaskActionCellProps) {
    const [openUpdate, setOpenUpdate] = useState(false);
    const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false);
    const { mutateAsync: deleteTask, isPending: isDeleting } = useDeleteTask();

    // Don't render anything if user cannot edit or delete
    if (!canEdit && !canDelete) {
        return null;
    }

    async function handleDelete() {
        const toast = new ToastNotification("delete-task");
        try {
            toast.loading("Deleting task...");
            const response = await deleteTask(task.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Task deleted successfully!");
            setOpenDeleteConfirm(false);
        } catch (error) {
            toast.error("Failed to delete task", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {canEdit && (
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setOpenUpdate(true);
                            }}
                        >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit Task
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <>
                            {canEdit && <DropdownMenuSeparator />}
                            <DropdownMenuItem
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setOpenDeleteConfirm(true);
                                }}
                                className="text-destructive focus:text-destructive"
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Task
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            <div onClick={(e) => e.stopPropagation()}>
                {canEdit && (
                    <UpdateTask
                        open={openUpdate}
                        defaultData={task}
                        setOpen={(v) => setOpenUpdate(v)}
                    />
                )}

                {canDelete && (
                    <AlertDialog
                        open={openDeleteConfirm}
                        onOpenChange={setOpenDeleteConfirm}
                    >
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete Task</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to delete &quot;
                                    {task.title}&quot;? This action cannot be
                                    undone. All associated time entries will
                                    also be cancelled.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel disabled={isDeleting}>
                                    Cancel
                                </AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={handleDelete}
                                    disabled={isDeleting}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                    {isDeleting ? "Deleting..." : "Delete"}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </div>
        </>
    );
}
