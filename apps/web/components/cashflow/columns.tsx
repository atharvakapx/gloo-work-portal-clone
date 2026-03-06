import type { CashflowMonth } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { type ColumnDef } from "@tanstack/react-table";

export const cashflowMonthlyTrendColumns: ColumnDef<CashflowMonth>[] = [
    {
        header: "Month",
        accessorKey: "month",
        cell: ({ row }) => row.original.month.replace("-", " "),
    },
    {
        header: "Revenue",
        accessorKey: "revenue",
        cell: ({ row }) => `$ ${formatNumber(row.original.revenue)}`,
    },
    {
        header: "Paid Invoices",
        accessorKey: "paidInvoices",
        cell: ({ row }) => (
            <span className="text-green-600">
                $ {formatNumber(row.original.paidInvoices)}
            </span>
        ),
    },
    {
        header: "Unpaid Invoices",
        accessorKey: "unpaidInvoices",
        cell: ({ row }) => (
            <span className="text-orange-500">
                $ {formatNumber(row.original.unpaidInvoices)}
            </span>
        ),
    },
    {
        header: "Total Costs",
        accessorKey: "totalCosts",
        cell: ({ row }) => `$ ${formatNumber(row.original.totalCosts)}`,
    },
    {
        header: "Net Cashflow",
        accessorKey: "netCashflow",
        cell: ({ row }) => {
            const value = Number(row.original.netCashflow);
            const isNegative = value < 0;
            const absValue = Math.abs(value);

            return (
                <span
                    className={
                        isNegative
                            ? "font-medium text-red-500"
                            : "font-medium text-green-600"
                    }
                >
                    {isNegative
                        ? `- $ ${formatNumber(absValue)}`
                        : `$ ${formatNumber(absValue)}`}
                </span>
            );
        },
    },
    {
        id: "netCashflowStatus",
        header: "Status",
        accessorKey: "netCashflow",
        cell: ({ row }) => {
            const isPositive = row.original.netCashflow >= 0;

            return (
                <Badge variant={isPositive ? "default" : "destructive"}>
                    {isPositive ? "Positive" : "Negative"}
                </Badge>
            );
        },
    },
];
