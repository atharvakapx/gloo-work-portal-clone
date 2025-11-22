import { SortableHeader } from "@/components/shared/sortable-header";
import { TaskActionCell } from "@/components/tasks/task-action-cell";
import type { Task } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";
import { AlertCircle } from "lucide-react";

export const columns: ColumnDef<Task>[] = [
    {
        accessorKey: "title",
        header: "Task",
        cell: ({ row: { original } }) => (
            <div className="flex items-center gap-2">
                {original.isUrgent && (
                    <AlertCircle
                        size={16}
                        className="text-destructive flex-shrink-0"
                    />
                )}
                <span
                    className="max-w-sm truncate font-medium"
                    title={original.title}
                >
                    {original.title}
                </span>
            </div>
        ),
    },
    {
        accessorKey: "createdBy",
        header: "Created By",
        cell: ({ row: { original } }) => original.createdBy.name,
    },
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row: { original } }) => (
            <span
                className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium",
                    {
                        "border-blue-200 bg-blue-50 text-blue-800":
                            original.status === "new",
                        "border-yellow-200 bg-yellow-50 text-yellow-800":
                            original.status === "in_progress",
                        "border-purple-200 bg-purple-50 text-purple-800":
                            original.status === "for_review",
                        "border-orange-200 bg-orange-50 text-orange-800":
                            original.status === "for_revision",
                        "border-gray-200 bg-gray-50 text-gray-800":
                            original.status === "on_hold",
                        "border-red-200 bg-red-50 text-red-800":
                            original.status === "delayed",
                        "border-green-200 bg-green-50 text-green-800":
                            original.status === "closed",
                    }
                )}
            >
                {Capitalize(original.status.replace("_", " "))}
            </span>
        ),
    },
    {
        accessorKey: "assignees",
        header: "Assignees",
        cell: ({ row: { original } }) => {
            const count = original.assignees?.length || 0;
            return (
                <span className="text-muted-foreground text-sm">
                    {count === 0
                        ? "Unassigned"
                        : `${count} assignee${count > 1 ? "s" : ""}`}
                </span>
            );
        },
    },
    // {
    //     accessorKey: "startDate",
    //     header: () => (
    //         <SortableHeader label="Start Date" columnKey="startDate" />
    //     ),
    //     cell: ({ row: { original } }) => (
    //         <span className="text-sm">
    //             {formatDateShort(original.startDate)}
    //         </span>
    //     ),
    // },
    {
        accessorKey: "dueDate",
        header: () => <SortableHeader label="Due Date" columnKey="dueDate" />,
        cell: ({ row: { original } }) => (
            <span className="text-sm">
                {original.dueDate ? formatDateShort(original.dueDate) : "N/A"}
            </span>
        ),
    },
    {
        id: "action",
        cell: ({ row }) => <TaskActionCell task={row.original} />,
    },
];
