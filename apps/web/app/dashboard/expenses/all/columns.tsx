"use client";
import { ExpenseDeleteButton } from "@/components/submit-expenses/expense-delete-button";
import { ExpensePaidButton } from "@/components/submit-expenses/expense-paid-button";
import type { Expense } from "@gloo-work-portal/api-types";
import {
    constructDateFromISOString,
    formatDate,
} from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns = ({
    isAdmin = false,
    isSuperAdmin = false,
}: {
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
} = {}): ColumnDef<Expense>[] => {
    const baseColumns: ColumnDef<Expense>[] = [
        {
            accessorKey: "submittedBy",
            header: "Submitted By",
            cell: ({ row }) =>
                Capitalize(row.original.submittedBy.name || "Unknown User"),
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
            cell: ({ row }) => (
                <span>{row.original.isPaid ? "Yes" : "No"}</span>
            ),
        },
        {
            accessorKey: "totalAmount",
            header: "Total Amount",
            cell: ({ row }) => {
                return `S$ ${formatNumber(row.original.totalAmount)}`;
            },
        },
    ];

    // Only show actions column if user is an admin
    if (isAdmin) {
        baseColumns.push({
            accessorKey: "action",
            header: "Actions",
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <ExpensePaidButton expense={row.original} />
                    {isSuperAdmin && (
                        <ExpenseDeleteButton expense={row.original} />
                    )}
                </div>
            ),
        });
    }

    return baseColumns;
};
