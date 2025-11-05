import { ClientActionCell } from "@/components/clients/client-action-cell";
import type { Client } from "@gloo-work-portal/api-types";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Client>[] = [
    {
        accessorKey: "organizationName",
        header: "Organization Name",
        cell: ({ row: { original } }) => original.organizationName || "N/A",
    },
    {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
            <span className="border-border rounded-full border px-3 py-1">
                {Capitalize(row.original.type)}
            </span>
        ),
    },
    {
        accessorKey: "createdBy",
        header: "Created by",
        cell: ({ row: { original } }) => original.createdBy.name,
    },
    {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row: { original } }) => original.phone || "N/A",
    },
    {
        id: "action",
        cell: ({ row }) => <ClientActionCell client={row.original} />,
    },
];
