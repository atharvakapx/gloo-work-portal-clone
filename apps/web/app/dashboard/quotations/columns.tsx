import type { Quotation } from "@gloo-work-portal/api-types";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Quotation>[] = [
    {
        accessorKey: "project",
        header: "Project",
        cell: ({ row: { original } }) => (
            <span className="max-w-20 truncate">{original.project.title}</span>
        ),
    },
    {
        accessorKey: "client",
        header: "Client",
        cell: ({ row: { original } }) => (
            <span className="max-w-20 truncate">
                {original.client.name ?? "N/A"}
            </span>
        ),
    },
    {
        accessorKey: "createdBy.name",
        header: "Created By",
        cell: ({ row: { original } }) => (
            <span className="max-w-20 truncate">{original.createdBy.name}</span>
        ),
    },
    {
        accessorKey: "pricingType",
        header: "Pricing Type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.pricingType)}
            </span>
        ),
    },
    {
        accessorKey: "totalCost",
        header: "Total Cost",
        cell: ({ row: { original } }) =>
            `S$ ${formatNumber(original.totalCost ?? 0)}`,
    },
    {
        accessorKey: "totalExternalCosts",
        header: "Total External Costs",
        cell: ({ row: { original } }) => {
            return original.totalExternalCosts
                ? `S$ ${formatNumber(original.totalExternalCosts)}`
                : "-";
        },
    },
];
