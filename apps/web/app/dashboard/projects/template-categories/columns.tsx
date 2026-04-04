import { TaskTemplateCategoryActionCell } from "@/components/task-template-category/task-template-category-action-cell";
import type { TaskTemplateCategory } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<TaskTemplateCategory>[] = [
    {
        accessorKey: "name",
        header: "Name",
        cell: ({ row: { original } }) => (
            <span className="block max-w-48 truncate font-medium">
                {original.name}
            </span>
        ),
    },
    {
        accessorKey: "description",
        header: "Description",
        cell: ({ row: { original } }) => (
            <span className="text-muted-foreground block max-w-64 truncate">
                {original.description ?? "-"}
            </span>
        ),
    },
    {
        accessorKey: "createdBy",
        header: "Created By",
        cell: ({ row: { original } }) => (
            <span className="block max-w-32 truncate">
                {original.createdBy.name}
            </span>
        ),
    },
    {
        id: "action",
        cell: ({ row }) => (
            <TaskTemplateCategoryActionCell category={row.original} />
        ),
    },
];
