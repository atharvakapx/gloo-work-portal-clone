"use client";

import { useDeleteUser } from "@/hooks/users/useDeleteUser";
import { useSession } from "@/lib/auth";
import type { User } from "@gloo-work-portal/api-types";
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
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Eye, Key, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { UpdateUser } from "./update-user";
import { UserAccess } from "./user-access";

export function UserActionCell({ user }: { user: User }) {
    const { data: session } = useSession();

    const [open, setOpen] = useState(false);
    const [openUpdate, setOpenUpdate] = useState(false);
    const [openAccess, setOpenAccess] = useState(false);

    const isAdmin = session?.user.type === USER_TYPES.ADMIN;

    const { mutateAsync } = useDeleteUser();

    async function deleteUserHandler() {
        const toast = new ToastNotification("delete-user");

        try {
            toast.loading("Deleting user");

            const response = await mutateAsync(user.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("User deleted successfully!");
            setOpen(false);
        } catch (error) {
            toast.error("Failed to delete user", {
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
                            <Link href={`/dashboard/users/${user.id}`}>
                                <Eye className="h-4 w-4" />
                                View
                            </Link>
                        </DropdownMenuItem>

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

                        {isAdmin && (
                            <DropdownMenuItem
                                onSelect={(e) => {
                                    e.preventDefault();
                                    setOpenAccess(true);
                                }}
                            >
                                <Key className="h-4 w-4" />
                                Access
                            </DropdownMenuItem>
                        )}

                        {isAdmin && (
                            <DropdownMenuItem
                                onSelect={(e) => {
                                    e.preventDefault();
                                    setOpen(true);
                                }}
                                variant="destructive"
                                disabled={session?.user.id === user.id}
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <div onClick={(e) => e.stopPropagation()}>
                <AlertDialog open={open} onOpenChange={setOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Are you absolutely sure?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will
                                permanently delete their account and remove
                                their data from our servers.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>

                            <AlertDialogAction onClick={deleteUserHandler}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

            {/* Wrap modals to prevent overlay clicks from bubbling */}
            <div onClick={(e) => e.stopPropagation()}>
                <UpdateUser
                    open={openUpdate}
                    defaultData={user}
                    setOpen={(v) => setOpenUpdate(v)}
                />

                <UserAccess
                    open={openAccess}
                    defaultData={user}
                    setOpen={(v) => setOpenAccess(v)}
                />
            </div>
        </>
    );
}
