import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { SortableHeader } from "@/components/shared/sortable-header";
import type { CashflowInvoice } from "@gloo-work-portal/api-types";
import { formatDate } from "@gloo-work-portal/utils/date";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<CashflowInvoice>[] = [
    {
        header: () => (
            <SortableHeader label="Invoice Date" columnKey="invoiceDate" />
        ),
        accessorKey: "invoiceDate",
        cell: ({ row }) => formatDate(row.original.invoiceDate),
    },
    {
        header: "Client",
        accessorKey: "clientName",
    },
    {
        header: "Project",
        accessorKey: "projectName",
    },
    {
        header: "Amount",
        accessorKey: "amount",
        cell: ({ row }) => `S$ ${formatNumber(row.original.amount)}`,
    },
    {
        header: "Status",
        accessorKey: "status",
        cell: ({ row }) => (
            <div className="flex">
                <InvoiceStatusBadge status={row.original.status} />
            </div>
        ),
    },
    {
        header: () => (
            <SortableHeader label="Paid Date" columnKey="updatedAt" />
        ),
        accessorKey: "paidDate",
        cell: ({ row }) => {
            const { paidDate } = row.original;
            if (!paidDate) {
                return <span className="text-muted-foreground">-</span>;
            }
            return formatDate(paidDate);
        },
    },
];
