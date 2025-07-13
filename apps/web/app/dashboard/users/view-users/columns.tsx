"use client";
import type { CreateUserSchema } from "@gloo-work-portal/validators/user";
import { type ColumnDef } from "@tanstack/react-table";

// This type is used to define the shape of our data.
// You can use a Zod schema here if you want.

export const columns: ColumnDef<CreateUserSchema>[] = [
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
];
