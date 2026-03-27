import { SortableHeader } from "@/components/shared/sortable-header";
import { getTaskStatusClass } from "@/components/tasks/status-styles";
import { TaskActionCell } from "@/components/tasks/task-action-cell";
import { InlineAssigneeEditor } from "@/components/tasks/task-details/task-workspace/inline-assignee-editor";
import type { Task } from "@gloo-work-portal/api-types";
import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type { ProjectAccessTypeValue } from "@gloo-work-portal/types/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { type ColumnDef } from "@tanstack/react-table";
import { AlertCircle } from "lucide-react";

type GetColumnsParams = {
    userAccessType?: ProjectAccessTypeValue;
    currentUserId?: string;
    isAdmin?: boolean;
};

const canEditTask = (
    task: Task,
    userAccessType?: ProjectAccessTypeValue,
    currentUserId?: string
): boolean => {
    // External users cannot edit
    if (userAccessType === PROJECT_ACCESS_TYPES.EXTERNAL) return false;

    // Managers can edit all tasks
    if (userAccessType === PROJECT_ACCESS_TYPES.MANAGER) return true;

    // Team members can only edit tasks assigned to them
    if (userAccessType === PROJECT_ACCESS_TYPES.TEAM) {
        return (
            task.assignees?.some((assignee) => assignee.id === currentUserId) ??
            false
        );
    }

    return false;
};

export const getColumns = ({
    userAccessType,
    currentUserId,
    isAdmin,
}: GetColumnsParams): ColumnDef<Task>[] => {
    const assigneeEditDisabled =
        !isAdmin && userAccessType !== PROJECT_ACCESS_TYPES.MANAGER;

    return [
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
                        getTaskStatusClass(original.status)
                    )}
                >
                    {Capitalize(original.status)}
                </span>
            ),
        },
        {
            accessorKey: "assignees",
            header: "Assignees",
            cell: ({ row: { original } }) => (
                <InlineAssigneeEditor
                    subtask={original}
                    disabled={assigneeEditDisabled}
                />
            ),
        },
        {
            accessorKey: "dueDate",
            header: () => (
                <SortableHeader label="Due Date" columnKey="dueDate" />
            ),
            cell: ({ row: { original } }) => (
                <span className="text-sm">
                    {original.dueDate
                        ? formatDateShort(original.dueDate)
                        : "N/A"}
                </span>
            ),
        },
        {
            id: "action",
            cell: ({ row }: { row: { original: Task } }) => (
                <TaskActionCell
                    task={row.original}
                    canEdit={canEditTask(
                        row.original,
                        userAccessType,
                        currentUserId
                    )}
                    canDelete={
                        isAdmin ||
                        userAccessType === PROJECT_ACCESS_TYPES.MANAGER ||
                        row.original.createdBy.id === currentUserId
                    }
                />
            ),
        },
    ];
};
