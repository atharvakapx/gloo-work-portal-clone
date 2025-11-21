"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    AlertCircle,
    Calendar,
    CheckSquare,
    Pencil,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { UpdateTask } from "./update-task";

type TaskCardProps = {
    task: Task;
    isDragOverlay?: boolean;
};

export default function TaskCard({
    task,
    isDragOverlay = false,
}: TaskCardProps) {
    const [openUpdate, setOpenUpdate] = useState(false);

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

    // Count subtasks (for future implementation)
    const subtaskCount = 0; // TODO: Add when subtask endpoint is ready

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
                            // href={`/dashboard/projects/${projectId}?taskId=${task.id}`}
                            href={"#"}
                            className="text-foreground mt-0.5 line-clamp-2 text-lg font-bold hover:underline"
                        >
                            {task.title}
                        </Link>
                        {task.isUrgent && (
                            <AlertCircle
                                size={18}
                                className="text-destructive mt-1 flex-shrink-0"
                            />
                        )}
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
                        {task.assignees && task.assignees.length > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                                <Users
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <div className="flex -space-x-1">
                                    {task.assignees
                                        .slice(0, 3)
                                        .map((assignee) => (
                                            <div
                                                key={assignee.id}
                                                className="bg-primary text-primary-foreground border-card flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-semibold"
                                                title={assignee.name}
                                            >
                                                {assignee.name
                                                    .substring(0, 2)
                                                    .toUpperCase()}
                                            </div>
                                        ))}
                                    {task.assignees.length > 3 && (
                                        <div className="bg-muted text-muted-foreground border-card flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-semibold">
                                            +{task.assignees.length - 3}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Subtasks Count */}
                        {subtaskCount > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                                <CheckSquare
                                    size={16}
                                    className="text-muted-foreground flex-shrink-0"
                                />
                                <span className="text-foreground font-medium">
                                    {subtaskCount} subtasks
                                </span>
                            </div>
                        )}
                    </div>

                    {/* FOOTER: Action buttons */}
                    {!isDragOverlay && (
                        <div className="mt-2 flex h-6 items-center justify-end">
                            <Button
                                size="icon"
                                variant="ghost"
                                className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                                onPointerDown={stopDrag}
                                onClick={() => setOpenUpdate(true)}
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <UpdateTask
                open={openUpdate}
                defaultData={task}
                setOpen={(v) => setOpenUpdate(v)}
            />
        </>
    );
}
