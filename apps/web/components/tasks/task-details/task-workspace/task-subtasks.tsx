"use client";

import { CreateTask } from "@/components/tasks/create-task";
import { getTaskStatusClass } from "@/components/tasks/status-styles";
import { UpdateTask } from "@/components/tasks/update-task";
import { formatMinutesToLabel } from "@/lib/date-time";
import { useSession } from "@/lib/auth";
import type { Project, Task } from "@gloo-work-portal/api-types";
import {
    PROJECT_ACCESS_TYPES,
    TASK_STATUS,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDateShort } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { AlertTriangle, Calendar, Clock, Edit, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type TaskSubtasksProps = {
    task: Task;
    project: Project;
};

export function TaskSubtasks({ task, project }: TaskSubtasksProps) {
    const { data: session } = useSession();
    const [editingSubtask, setEditingSubtask] = useState<Task | null>(null);

    const isExternalUser = useMemo(() => {
        const userProjectAccess = project.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType === PROJECT_ACCESS_TYPES.EXTERNAL;
    }, [project.team, session?.user.id]);

    const completedCount =
        task.subtasks?.filter((st) => st.status === TASK_STATUS.CLOSED)
            .length || 0;

    const hasSubtasks = task.subtasks && task.subtasks.length > 0;

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-foreground text-lg font-semibold">
                        Subtasks
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {completedCount} of {task.subtaskCount || 0} completed
                    </p>
                </div>

                {!isExternalUser && (
                    <CreateTask
                        projectId={task.projectId}
                        parentTaskId={task.id}
                        triggerText="Add Subtask"
                    />
                )}
            </div>

            {/* Subtasks Table */}
            {hasSubtasks ? (
                <div className="border-border rounded-lg border">
                    {/* Header */}
                    <div className="border-border bg-muted/30 grid grid-cols-12 gap-4 border-b px-4 py-3 text-sm font-medium">
                        <div className="col-span-4">Subtask</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-2">Assignees</div>
                        <div className="col-span-2">Due Date</div>
                        <div className="col-span-1">Time</div>
                        <div className="col-span-1 text-right">Actions</div>
                    </div>

                    {/* Subtask Rows */}
                    <div className="divide-border divide-y">
                        {task.subtasks?.map((subtask) => {
                            const timeLabel = formatMinutesToLabel(
                                subtask.totalTimeMinutes
                            );

                            return (
                                <Link
                                    key={subtask.id}
                                    href={`/dashboard/projects/${task.projectId}/tasks/${subtask.id}`}
                                    className={cn(
                                        "hover:bg-muted/30 group relative grid grid-cols-12 gap-4 px-4 py-3 transition-colors",
                                        subtask.isUrgent &&
                                            "bg-destructive/5 hover:bg-destructive/10"
                                    )}
                                >
                                    {/* Urgent indicator */}
                                    {subtask.isUrgent && (
                                        <div className="bg-destructive absolute inset-y-0 left-0 w-1" />
                                    )}

                                    {/* Title with urgent icon */}
                                    <div className="col-span-4 flex items-center gap-2">
                                        {subtask.isUrgent && (
                                            <div title="Urgent Task">
                                                <Zap
                                                    size={16}
                                                    className="text-destructive flex-shrink-0 animate-pulse"
                                                />
                                            </div>
                                        )}
                                        <span
                                            className={cn(
                                                "line-clamp-2 break-words",
                                                subtask.status ===
                                                    TASK_STATUS.CLOSED
                                                    ? "text-muted-foreground line-through"
                                                    : "text-foreground font-medium"
                                            )}
                                            title={subtask.title}
                                        >
                                            {subtask.title}
                                        </span>
                                    </div>

                                    {/* Status */}
                                    <div className="col-span-2 flex items-center">
                                        <span
                                            className={cn(
                                                "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                                                getTaskStatusClass(
                                                    subtask.status
                                                )
                                            )}
                                        >
                                            {Capitalize(subtask.status)}
                                        </span>
                                    </div>

                                    {/* Assignees */}
                                    <div className="col-span-2 flex items-center">
                                        {subtask.assignees?.length ? (
                                            <div className="flex">
                                                {subtask.assignees.length > 1
                                                    ? `${subtask.assignees.length} assignees`
                                                    : `${subtask.assignees.length} assignee`}
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground text-sm">
                                                Unassigned
                                            </span>
                                        )}
                                    </div>

                                    {/* Due Date */}
                                    <div className="col-span-2 flex items-center text-sm">
                                        {subtask.dueDate ? (
                                            <div className="flex items-center gap-1.5">
                                                <Calendar
                                                    size={14}
                                                    className="text-muted-foreground"
                                                />
                                                <span>
                                                    {formatDateShort(
                                                        subtask.dueDate
                                                    )}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                Not set
                                            </span>
                                        )}
                                    </div>

                                    {/* Time Planned */}
                                    <div className="col-span-1 flex items-center">
                                        {timeLabel ? (
                                            <div className="text-foreground flex items-center gap-1 text-sm">
                                                <span>{timeLabel}</span>
                                            </div>
                                        ) : (
                                            <div
                                                className="flex items-center gap-1 text-xs text-orange-600"
                                                title="Not yet scheduled in Time Manager"
                                            >
                                                <AlertTriangle
                                                    size={14}
                                                    className="text-orange-500"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    {!isExternalUser && (
                                        <div className="col-span-1 flex items-center justify-end">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    setEditingSubtask(subtask);
                                                }}
                                                className="opacity-0 transition-opacity group-hover:opacity-100"
                                            >
                                                <Edit size={14} />
                                            </Button>
                                        </div>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="border-border bg-muted/20 flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
                    <Clock
                        size={48}
                        className="text-muted-foreground mb-4 opacity-50"
                    />
                    <h3 className="text-foreground mb-2 text-lg font-semibold">
                        No subtasks yet
                    </h3>
                    <p className="text-muted-foreground mb-4 text-sm">
                        {isExternalUser
                            ? "This task has no subtasks"
                            : "Break down this task into smaller, manageable subtasks"}
                    </p>
                    {!isExternalUser && (
                        <CreateTask
                            projectId={task.projectId}
                            parentTaskId={task.id}
                            triggerText="Create First Subtask"
                        />
                    )}
                </div>
            )}

            {/* Info Note */}
            {hasSubtasks && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900 dark:bg-blue-950/20">
                    <AlertTriangle
                        size={16}
                        className="mt-0.5 flex-shrink-0 text-blue-600 dark:text-blue-400"
                    />
                    <p className="text-xs text-blue-800 dark:text-blue-200">
                        <strong>Time Manager Integration:</strong> This section
                        shows the total time planned for each subtask. The
                        warning icon{" "}
                        <AlertTriangle
                            size={12}
                            className="inline text-orange-500"
                        />{" "}
                        highlights subtasks that have not been plotted in Time
                        Manager yet.
                    </p>
                </div>
            )}

            {/* Edit Subtask Modal */}
            {!isExternalUser && editingSubtask && (
                <UpdateTask
                    open={!!editingSubtask}
                    setOpen={(open) => !open && setEditingSubtask(null)}
                    defaultData={editingSubtask}
                />
            )}
        </div>
    );
}
