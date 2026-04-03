"use client";

import { useDeleteClient } from "@/hooks/clients/useDeleteClient";
import type { Client } from "@gloo-work-portal/api-types";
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
import { useSession } from "@/lib/auth";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { UpdateClient } from "./update-client";

export function ClientActionCell({ client }: { client: Client }) {
    const { data: session } = useSession();
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    const [openUpdate, setOpenUpdate] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);

    const { mutateAsync } = useDeleteClient();

    async function deleteClientHandler() {
        const toast = new ToastNotification("delete-client");

        try {
            toast.loading("Deleting client");

            const response = await mutateAsync(client.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Client deleted successfully!");
            setOpenDelete(false);
        } catch (error) {
            toast.error("Failed to delete client", {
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
                        <DropdownMenuItem asChild>
                            <Link href={`/dashboard/clients/${client.id}`}>
                                <Eye className="h-4 w-4" />
                                View
                            </Link>
                        </DropdownMenuItem>

                        {isAdmin && (
                            <>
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
                            </>
                        )}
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
                                permanently delete client from our servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteClientHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            {/* Wrap modals to prevent overlay clicks from bubbling */}
            <div onClick={(e) => e.stopPropagation()}>
                <UpdateClient
                    open={openUpdate}
                    defaultData={client}
                    setOpen={(v) => setOpenUpdate(v)}
                />
            </div>
        </>
    );
}
