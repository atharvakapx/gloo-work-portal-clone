import { UpdateQuotation } from "@/components/quotations/update-quotation";
import type { Quotation } from "@gloo-work-portal/api-types";
import { QUOTATION_STATUS } from "@gloo-work-portal/constants/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

const STATUS_STYLES: Record<string, string> = {
    [QUOTATION_STATUS.PENDING]:
        "border-yellow-200 bg-yellow-50 text-yellow-800",
    [QUOTATION_STATUS.APPROVED]: "border-green-200 bg-green-50 text-green-800",
    [QUOTATION_STATUS.REJECTED]: "border-red-200 bg-red-50 text-red-800",
};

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
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row: { original } }) => (
            <span
                className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium",
                    STATUS_STYLES[original.status] ??
                        "border-muted-foreground text-muted-foreground"
                )}
            >
                {Capitalize(original.status)}
            </span>
        ),
    },
    {
        id: "actions",
        header: "",
        cell: ({ row }) => (
            <div className="flex justify-end">
                <UpdateQuotation quotation={row.original} />
            </div>
        ),
    },
];
