"use client";

import { UpdateTaskTemplateCategory } from "@/components/task-template-category/update-task-template-category";
import { useDeleteTaskTemplateCategory } from "@/hooks/task-template-categories/useDeleteTaskTemplateCategory";
import type { TaskTemplateCategory } from "@gloo-work-portal/api-types";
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
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

export function TaskTemplateCategoryActionCell({
    category,
}: {
    category: TaskTemplateCategory;
}) {
    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);

    const { mutateAsync } = useDeleteTaskTemplateCategory();

    async function deleteHandler() {
        const toast = new ToastNotification("delete-task-template-category");

        try {
            toast.loading("Deleting template category");

            const response = await mutateAsync(category.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Template category deleted successfully!");
            setOpenDelete(false);
        } catch (error) {
            toast.error("Failed to delete template category", {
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
                                setOpenEdit(true);
                            }}
                        >
                            <Pencil className="h-4 w-4" />
                            Edit
                        </DropdownMenuItem>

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
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <UpdateTaskTemplateCategory
                open={openEdit}
                setOpen={setOpenEdit}
                defaultData={category}
            />

            <div onClick={(e) => e.stopPropagation()}>
                <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete this template category.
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
        </>
    );
}
