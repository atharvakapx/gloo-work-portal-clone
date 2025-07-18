"use client";
import type { Expense } from "@gloo-work-portal/api-types";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

// This type is used to define the shape of our data.
// You can use a Zod schema here if you want.

export const columns: ColumnDef<Expense>[] = [
    {
        accessorKey: "type",
        header: "Project Type",
        cell: ({ row }) => (
            <Link
                href={`/dashboard/expenses/${row.original.projectId}`}
                className="hover:underline"
            >
                {Capitalize(row.original.type)}
            </Link>
        ),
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
