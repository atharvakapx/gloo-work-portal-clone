import { TaskTemplateActionCell } from "@/components/task-template/task-template-action-cell";
import type { TaskTemplate } from "@gloo-work-portal/api-types";
import { type ColumnDef } from "@tanstack/react-table";

export function getColumns(
    canDelete: boolean,
    onEdit: (templateId: string) => void,
    onAddSubtask: (templateId: string) => void
): ColumnDef<TaskTemplate>[] {
    return [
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
            accessorKey: "category",
            header: "Category",
            cell: ({ row: { original } }) => (
                <span className="block max-w-36 truncate">
                    {original.category.name}
                </span>
            ),
        },
        {
            accessorKey: "client",
            header: "Client",
            cell: ({ row: { original } }) => (
                <span className="block max-w-36 truncate">
                    {original.client?.name ?? "-"}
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
                <TaskTemplateActionCell
                    template={row.original}
                    canDelete={canDelete}
                    onEdit={onEdit}
                    onAddSubtask={onAddSubtask}
                />
            ),
        },
    ];
}
