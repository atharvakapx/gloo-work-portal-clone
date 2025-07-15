"use client";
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
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@gloo-work-portal/ui/components/avatar";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { CreateUserSchema } from "@gloo-work-portal/validators/user";
import { type ColumnDef } from "@tanstack/react-table";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

function UserActionCell({ id }: { id: string }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                        <Link href={`/dashboard/users/${id}`}>
                            <Eye className="h-4 w-4" />
                            View
                        </Link>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem>
                        <Pencil className="h-4 w-4" />
                        Edit
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        onSelect={(e) => {
                            e.preventDefault();
                            setOpen(true);
                        }}
                        variant="destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                        Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <AlertDialog open={open} onOpenChange={setOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Are you absolutely sure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently
                            delete their account and remove their data from our
                            servers.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                // TODO: Call delete API
                                console.log("Deleting user:", id);
                                setOpen(false);
                            }}
                        >
                            Continue
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

const profileImg =
    "https://static.vecteezy.com/system/resources/previews/005/544/718/non_2x/profile-icon-design-free-vector.jpg";

export const columns: ColumnDef<CreateUserSchema & { id: string }>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
            <Link href={`/dashboard/users/${row.original.id}`}>
                <div className="flex items-center gap-2">
                    <Avatar className="size-6">
                        <AvatarImage src={profileImg} alt="profile" />
                        <AvatarFallback>G</AvatarFallback>
                    </Avatar>

                    <h6 className="hover:underline">
                        {row.original.name ?? "N/A"}
                    </h6>
                </div>
            </Link>
        ),
    },
    {
        accessorKey: "email",
        header: "Email",
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.type)}
            </span>
        ),
    },
    {
        accessorKey: "role",
        header: "Role",
    },
    {
        accessorKey: "discordUsername",
        header: "Discord",
    },
    {
        id: "action",
        cell: ({ row }) => <UserActionCell id={row.original.id} />,
    },
];
