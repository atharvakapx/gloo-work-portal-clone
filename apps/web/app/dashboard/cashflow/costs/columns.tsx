import { CostActionCell } from "@/components/costs/cost-action-cell";
import type { Cost } from "@gloo-work-portal/api-types";
import { COST_TYPES } from "@gloo-work-portal/constants/db";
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
        cell: ({ row }) => {
            const { type, renewalType } = row.original;
            if (type === COST_TYPES.FIXED) {
                return (
                    <span className="border-border rounded-full border px-3 py-1">
                        One-time
                    </span>
                );
            }
            return renewalType ? (
                <span className="border-border rounded-full border px-3 py-1">
                    {Capitalize(renewalType)}
                </span>
            ) : (
                <span className="text-muted-foreground">-</span>
            );
        },
    },
    {
        header: "Date",
        accessorKey: "renewalDate",
        cell: ({ row }) => {
            const { type, renewalDate } = row.original;
            if (!renewalDate) {
                return <span className="text-muted-foreground">-</span>;
            }
            const label = type === COST_TYPES.FIXED ? "Payment" : "Renewal";
            return <span title={label}>{formatDate(renewalDate)}</span>;
        },
    },
    {
        header: "Status",
        accessorKey: "isOngoing",
        cell: ({ row }) => {
            const { type, isOngoing, endDate } = row.original;
            if (type === COST_TYPES.FIXED) {
                return <span className="text-muted-foreground text-sm">-</span>;
            }
            if (isOngoing) {
                return (
                    <span className="border-border rounded-full border bg-green-500/10 px-3 py-1 text-green-700 dark:text-green-400">
                        Ongoing
                    </span>
                );
            }
            return endDate ? (
                <span className="text-muted-foreground text-sm">
                    Ends {formatDate(endDate)}
                </span>
            ) : (
                <span className="text-muted-foreground">-</span>
            );
        },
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
