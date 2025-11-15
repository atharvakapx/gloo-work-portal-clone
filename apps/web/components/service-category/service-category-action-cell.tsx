"use client";

import { useDeleteServiceCategory } from "@/hooks/service-categories/useDeleteServiceCategory";
import type { ServiceCategory } from "@gloo-work-portal/api-types";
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
import { MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

export function ServiceCategoryActionCell({
    category,
}: {
    category: ServiceCategory;
}) {
    const [openDelete, setOpenDelete] = useState(false);

    const { mutateAsync } = useDeleteServiceCategory();

    async function deleteServiceCategoryHandler() {
        const toast = new ToastNotification("delete-service-category");

        try {
            toast.loading("Deleting service category");

            const response = await mutateAsync(category.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Service category deleted successfully!");
            setOpenDelete(false);
        } catch (error) {
            toast.error("Failed to delete service category", {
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

            <div onClick={(e) => e.stopPropagation()}>
                <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete service category from our
                                servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction
                                onClick={deleteServiceCategoryHandler}
                            >
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}
