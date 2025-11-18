import { ServiceCategoryActionCell } from "@/components/service-category/service-category-action-cell";
import type { ServiceCategory } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<ServiceCategory>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => original.name,
    },
    {
        accessorKey: "createdBy",
        header: "Created By",
        cell: ({ row: { original } }) => original.createdBy.name,
    },
    {
        accessorKey: "description",
        header: "Description",
        cell: ({ row: { original } }) => (
            <span className="max-w-32 truncate">
                {original.description ?? "-"}
            </span>
        ),
    },
    {
        id: "action",
        cell: ({ row }) => (
            <ServiceCategoryActionCell category={row.original} />
        ),
    },
];
