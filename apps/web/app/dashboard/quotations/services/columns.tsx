import { ServiceActionCell } from "@/components/services/service-action-cell";
import type { Service } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Service>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => original.name,
    },
    {
        accessorKey: "category",
        header: "Category",
        cell: ({ row: { original } }) => original.category.name,
    },
    {
        accessorKey: "assignedTo",
        header: "Assigned To",
        cell: ({ row: { original } }) => original.assignedTo.name,
    },
    {
        accessorKey: "sHours",
        header: "S Hours",
        cell: ({ row: { original } }) => original.sHours,
    },
    {
        accessorKey: "nsHours",
        header: "NS Hours",
        cell: ({ row: { original } }) => original.nsHours,
    },
    {
        accessorKey: "baseCost",
        header: "Base Cost",
        cell: ({ row: { original } }) => original.baseCost ?? "-",
    },
    {
        accessorKey: "agencyCost",
        header: "Agency Cost",
        cell: ({ row: { original } }) => original.agencyCost ?? "-",
    },
    {
        id: "action",
        cell: ({ row }) => <ServiceActionCell service={row.original} />,
    },
];
