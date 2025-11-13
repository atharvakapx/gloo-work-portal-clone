"use client";

import { useDeleteCost } from "@/hooks/costs/useDeleteCost";
import type { Cost } from "@gloo-work-portal/api-types";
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
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { UpdateCost } from "./update-cost";

export function CostActionCell({ cost }: { cost: Cost }) {
    const [openUpdate, setOpenUpdate] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);

    const { mutateAsync } = useDeleteCost();

    async function deleteCostHandler() {
        const toast = new ToastNotification("delete-cost");

        try {
            toast.loading("Deleting cost");

            const response = await mutateAsync(cost.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Cost deleted successfully!");
            setOpenDelete(false);
        } catch (error) {
            toast.error("Failed to delete cost", {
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
                        {/* <DropdownMenuItem asChild>
                            <Link href={`/dashboard/cashflow/costs/${cost.id}`}>
                                <Eye className="h-4 w-4" />
                                View
                            </Link>
                        </DropdownMenuItem> */}

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            onSelect={(e) => {
                                e.preventDefault();
                                setOpenUpdate(true);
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

            <div onClick={(e) => e.stopPropagation()}>
                <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently remove data from our servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteCostHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            {/* Wrap modals to prevent overlay clicks from bubbling */}
            <div onClick={(e) => e.stopPropagation()}>
                <UpdateCost
                    open={openUpdate}
                    defaultData={cost}
                    setOpen={(v) => setOpenUpdate(v)}
                />
            </div>
        </>
    );
}
