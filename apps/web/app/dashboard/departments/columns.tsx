import { DepartmentActionCell } from "@/components/departments/department-action-cell";
import type { Department } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Department>[] = [
    {
        accessorKey: "name",
        header: "Name",
    },
    {
        header: "Created By",
        accessorKey: "createdBy",
        cell: ({ row }) => row.original.createdBy.name,
    },
    {
        accessorKey: "baseRatePerHour",
        header: "Base Rate",
        cell: ({ row }) =>
            row.original.baseRatePerHour
                ? `$ ${row.original.baseRatePerHour}`
                : "N/A",
    },
    {
        header: "Agency Rate",
        accessorKey: "agencyRatePerHour",
        cell: ({ row }) =>
            row.original.agencyRatePerHour
                ? `$ ${row.original.agencyRatePerHour}`
                : "N/A",
    },
    {
        id: "action",
        cell: ({ row }) => <DepartmentActionCell department={row.original} />,
    },
];
