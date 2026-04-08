"use client";

import { useDeleteTaskTemplate } from "@/hooks/task-templates/useDeleteTaskTemplate";
import type { TaskTemplate } from "@gloo-work-portal/api-types";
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
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { ListTodo, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

export function TaskTemplateActionCell({
    template,
    canDelete = false,
    onEdit,
    onAddSubtask,
}: {
    template: TaskTemplate;
    canDelete?: boolean;
    onEdit?: (templateId: string) => void;
    onAddSubtask?: (templateId: string) => void;
}) {
    const [openDelete, setOpenDelete] = useState(false);
    const { mutateAsync } = useDeleteTaskTemplate();

    async function deleteHandler() {
        const toast = new ToastNotification("delete-task-template");

        try {
            toast.loading("Deleting template");

            const response = await mutateAsync(template.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template deleted successfully!");
            setOpenDelete(false);
        } catch (error) {
            toast.error("Failed to delete template", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                onEdit?.(template.id);
                            }}
                        >
                            <Pencil className="h-4 w-4" />
                            Edit
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                onAddSubtask?.(template.id);
                            }}
                        >
                            <ListTodo className="h-4 w-4" />
                            Add Subtask
                        </DropdownMenuItem>

                        {canDelete && (
                            <DropdownMenuItem
                                onSelect={(e) => {
                                    e.preventDefault();
                                    setOpenDelete(true);
                                }}
                                variant="destructive"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {canDelete && (
                <div onClick={(e) => e.stopPropagation()}>
                    <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>
                                    Are you absolutely sure?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will
                                    permanently delete this template and all its
                                    sub-templates.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>

                                <AlertDialogAction onClick={deleteHandler}>
                                    Continue
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            )}
        </>
    );
}
