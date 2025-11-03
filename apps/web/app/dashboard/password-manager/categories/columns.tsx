import { PasswordCategoryActionCell } from "@/components/password-category/password-category-action-cell";
import type { PasswordCategory } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<PasswordCategory>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => original.name,
    },
    {
        accessorKey: "createdBy",
        header: "Created By",
        cell: ({ row: { original } }) => original.createdBy.name,
    },
    {
        id: "action",
        cell: ({ row }) => (
            <PasswordCategoryActionCell category={row.original} />
        ),
    },
];
