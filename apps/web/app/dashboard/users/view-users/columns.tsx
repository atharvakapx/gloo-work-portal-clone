"use client";
import { Button } from "@gloo-work-portal/ui/components/button";
import type { CreateUserSchema } from "@gloo-work-portal/validators/user";
import { IconDotsVertical } from "@tabler/icons-react";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

export const columns: ColumnDef<CreateUserSchema & { id: string }>[] = [
    {
        accessorKey: "name",
        header: "Name",
    },
    {
        accessorKey: "email",
        header: "Email",
    },
    {
        accessorKey: "type",
        header: "Type",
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
        cell: ({ row: { original } }) => (
            <Button variant="ghost" asChild>
                <Link href={`/dashboard/users/${original.id}`}>
                    <IconDotsVertical />
                </Link>
            </Button>
        ),
    },
];
