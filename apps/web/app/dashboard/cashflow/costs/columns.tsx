import { CostActionCell } from "@/components/costs/cost-action-cell";
import type { Cost } from "@gloo-work-portal/api-types";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Cost>[] = [
    {
        header: "Name",
        accessorKey: "name",
    },
    {
        header: "Cost",
        accessorKey: "cost",
        cell: ({ row }) => `S$ ${formatNumber(row.original.cost)}`,
    },
    {
        header: "Type",
        accessorKey: "type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.type)}
            </span>
        ),
    },
    {
        header: "Renewal Type",
        accessorKey: "renewalType",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.renewalType)}
            </span>
        ),
    },
    {
        header: "Renewal Date",
        accessorKey: "renewalDate",
        cell: ({ row }) => formatDate(row.original.renewalDate),
    },
    {
        header: "Created By",
        accessorKey: "createdBy",
        cell: ({ row }) => row.original.createdBy.name || "Unknown User",
    },
    {
        id: "action",
        cell: ({ row }) => <CostActionCell cost={row.original} />,
    },
];
