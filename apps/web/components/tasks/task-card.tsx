"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Calendar, CheckSquare, User, Users } from "lucide-react";
import Link from "next/link";
import { TaskActionCell } from "./task-action-cell";

type TaskCardProps = {
    task: Task;
    isDragOverlay?: boolean;
    canEditTask?: boolean;
    canDeleteTask?: boolean;
};

export default function TaskCard({
    task,
    isDragOverlay = false,
    canEditTask = true,
    canDeleteTask = false,
}: TaskCardProps) {
    const { attributes, listeners, setNodeRef, transform, isDragging } =
        useDraggable({
            id: task.id,
            disabled: isDragOverlay,
        });

    const style = { transform: CSS.Translate.toString(transform) };

    // Helper: prevent drag interaction on buttons
    const stopDrag = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <>
            <div
                ref={setNodeRef}
                style={style}
                {...attributes}
                {...(isDragOverlay ? {} : listeners)}
                className={cn(isDragging ? "opacity-50" : "opacity-100")}
            >
                <div
                    className={cn(
                        "bg-card border-border relative flex cursor-grab flex-col gap-3 rounded-lg border p-4 shadow-md transition-all duration-200 hover:shadow-lg",
                        // Urgent Border Style (Left side)
                        task.isUrgent
                            ? "border-l-destructive border-l-4"
                            : "border-l-primary border-l-4",
                        // Drag overlay specific styles
                        isDragOverlay && "border-primary border-2 shadow-2xl"
                    )}
                >
                    {/* Title with Urgent Indicator */}
                    <div className="flex items-start gap-2">
                        <Link
                            href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                            className="text-foreground mt-0.5 line-clamp-2 text-lg font-bold hover:underline"
                        >
                            {task.title}
                        </Link>
                    </div>

                    {/* DETAILS LAYOUT */}
                    <div className="flex flex-col gap-3">
                        {/* Created By */}
                        <div className="flex items-center gap-2 text-sm">
                            <User
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground truncate font-medium">
                                {task.createdBy.name}
                            </span>
                        </div>

                        {/* Due Date */}
                        {task.dueDate && (
                            <div className="flex items-center gap-2 text-sm">
                                <Calendar
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <span className="text-foreground font-medium">
                                    {formatDate(task.dueDate)}
                                </span>
                            </div>
                        )}

                        {/* Assignees */}
                        {task.assignees && (
                            <div className="flex items-center gap-2 text-sm">
                                <Users
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />

                                <div className="flex -space-x-1">
                                    {task.assignees
                                        .map((a) => a.name)
                                        .join(", ")}
                                </div>
                            </div>
                        )}

                        {/* Subtasks Count */}
                        {task.subtaskCount && (
                            <div className="flex items-center gap-2 text-sm">
                                <CheckSquare
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <span className="text-foreground font-medium">
                                    {task.subtaskCount}{" "}
                                    {task.subtaskCount > 1
                                        ? "subtasks"
                                        : "subtask"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* FOOTER: Priority Badge | Action buttons */}
                    <div className="mt-2 flex h-6 items-center justify-between">
                        {task.isUrgent ? <UrgentBadge /> : <div />}

                        {/* Action Button - Only show when not drag overlay */}
                        {!isDragOverlay && (canEditTask || canDeleteTask) && (
                            <div
                                className="flex gap-1"
                                onPointerDown={stopDrag}
                            >
                                <TaskActionCell
                                    task={task}
                                    canEdit={canEditTask}
                                    canDelete={canDeleteTask}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

function UrgentBadge() {
    return (
        <span className="bg-destructive text-destructive-foreground border-destructive rounded-full border px-2 py-0.5 text-xs font-semibold">
            Urgent
        </span>
    );
}
