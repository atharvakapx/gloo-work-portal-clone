"use client";
import type { Expense } from "@gloo-work-portal/api-types";
import {
    constructDateFromISOString,
    formatDate,
} from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

export const columns: ColumnDef<Expense>[] = [
    {
        accessorKey: "submittedBy",
        header: "Submitted By",
        cell: ({ row }) => (
            <Link
                href={`/dashboard/expenses/${row.original.id}`}
                className="hover:underline"
            >
                {Capitalize(row.original.submittedBy.name || "Unknown User")}
            </Link>
        ),
    },
    {
        accessorKey: "paymentDate",
        header: "Payment Date",
        cell: ({ row }) => (
            <span>
                {formatDate(
                    constructDateFromISOString(row.original.paymentDate)
                )}
            </span>
        ),
    },
    {
        accessorKey: "type",
        header: "Project Type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.type)}
            </span>
        ),
    },
    {
        accessorKey: "isPaid",
        header: "Paid",
        cell: ({ row }) => <span>{row.original.isPaid ? "Yes" : "No"}</span>,
    },
    {
        accessorKey: "totalAmount",
        header: "Total Amount",
        cell: ({ row }) => {
            return `S$ ${formatNumber(row.original.totalAmount)}`;
        },
    },
];
