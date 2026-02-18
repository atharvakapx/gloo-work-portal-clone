import { ClientActionCell } from "@/components/clients/client-action-cell";
import type { Client } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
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
        accessorKey: "isActive",
        header: "Status",
        cell: ({ row: { original } }) => (
            <Badge variant={original.isActive ? "default" : "secondary"}>
                {original.isActive ? "Active" : "Inactive"}
            </Badge>
        ),
    },
    {
        id: "action",
        cell: ({ row }) => <ClientActionCell client={row.original} />,
    },
];
