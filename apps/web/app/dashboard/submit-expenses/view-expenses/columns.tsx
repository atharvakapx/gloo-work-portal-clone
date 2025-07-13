"use client";
import { formatNumber } from "@gloo-work-portal/utils/general";
import type { CreateExpenseSchema } from "@gloo-work-portal/validators/expense";
import { type ColumnDef } from "@tanstack/react-table";

// This type is used to define the shape of our data.
// You can use a Zod schema here if you want.

export const columns: ColumnDef<CreateExpenseSchema>[] = [
    {
        accessorKey: "type",
        header: "Project Type",
    },
    {
        accessorKey: "paymentDate",
        header: "Payment Date",
    },
    {
        accessorKey: "items",
        header: "Total Amount",
        cell: ({ row }) => {
            return `$${formatNumber(
                row.original.items.reduce((prev, value) => {
                    return prev + value.amount;
                }, 0)
            )}`;
        },
    },
];
