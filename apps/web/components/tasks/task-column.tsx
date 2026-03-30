"use client";

import { useDndMonitor, useDroppable } from "@dnd-kit/core";
import {
    SortableContext,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Task } from "@gloo-work-portal/api-types";
import { PROJECT_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type {
    ProjectAccessTypeValue,
    TaskStatusValue,
} from "@gloo-work-portal/types/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import TaskCard from "./task-card";

type TaskColumnProps = {
    id: TaskStatusValue;
    title: string;
    tasks: Task[];
    userAccessType?: ProjectAccessTypeValue;
    currentUserId?: string;
    isAdmin?: boolean;
};

export default function TaskColumn({
    id,
    title,
    tasks,
    userAccessType,
    currentUserId,
    isAdmin,
}: TaskColumnProps) {
    const { setNodeRef, isOver } = useDroppable({ id });
    const [isDragging, setIsDragging] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const canEditTask = (task: Task): boolean => {
        // External users cannot edit
        if (userAccessType === PROJECT_ACCESS_TYPES.EXTERNAL) return false;

        // Managers can edit all tasks
        if (userAccessType === PROJECT_ACCESS_TYPES.MANAGER) return true;

        // Team members can only edit tasks assigned to them
        if (userAccessType === PROJECT_ACCESS_TYPES.TEAM) {
            return (
                task.assignees?.some(
                    (assignee) => assignee.id === currentUserId
                ) ?? false
            );
        }

        return false;
    };

    const canDeleteTask = (task: Task): boolean => {
        return (
            isAdmin === true ||
            userAccessType === PROJECT_ACCESS_TYPES.MANAGER ||
            task.createdBy.id === currentUserId
        );
    };

    // Monitor drag state to conditionally disable overflow
    useDndMonitor({
        onDragStart: () => setIsDragging(true),
        onDragEnd: () => setIsDragging(false),
    });

    // Auto-scroll functionality when dragging near edges
    useEffect(() => {
        if (!isDragging || !scrollRef.current) return;

        const scrollContainer = scrollRef.current;
        let animationId: number;

        const handleMouseMove = (e: MouseEvent) => {
            const rect = scrollContainer.getBoundingClientRect();
            const scrollTop = scrollContainer.scrollTop;
            const scrollHeight = scrollContainer.scrollHeight;
            const clientHeight = scrollContainer.clientHeight;

            const threshold = 50; // pixels from top/bottom to trigger scroll
            const scrollSpeed = 5;

            if (e.clientY < rect.top + threshold && scrollTop > 0) {
                // Scroll up
                scrollContainer.scrollTop = Math.max(
                    0,
                    scrollTop - scrollSpeed
                );
            } else if (
                e.clientY > rect.bottom - threshold &&
                scrollTop < scrollHeight - clientHeight
            ) {
                // Scroll down
                scrollContainer.scrollTop = Math.min(
                    scrollHeight - clientHeight,
                    scrollTop + scrollSpeed
                );
            }
        };

        const animate = () => {
            animationId = requestAnimationFrame(animate);
        };

        document.addEventListener("mousemove", handleMouseMove);
        animate();

        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            cancelAnimationFrame(animationId);
        };
    }, [isDragging]);

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "border-border bg-muted/70 flex h-full w-80 min-w-80 flex-col rounded-lg border px-4 py-3 shadow-sm transition-all duration-200",
                // Visual feedback when dragging over
                isOver && "border-primary bg-primary/5 border-2 shadow-lg"
            )}
        >
            <h2 className="text-foreground mb-4 text-base font-semibold tracking-tight">
                {title}{" "}
                {tasks.length > 0 && (
                    <span className="text-muted-foreground text-sm">
                        ({tasks.length})
                    </span>
                )}
            </h2>

            {/* Drop Zone for Tasks */}
            <SortableContext
                items={tasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
            >
                <div
                    ref={scrollRef}
                    className="flex min-h-20 flex-1 flex-col gap-3 overflow-y-auto"
                >
                    {tasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            canEditTask={canEditTask(task)}
                            canDeleteTask={canDeleteTask(task)}
                        />
                    ))}

                    {/* Empty space at bottom to ensure drop area when column is full */}
                    {tasks.length > 0 && (
                        <div
                            className={cn(
                                "min-h-16 rounded-lg transition-all duration-200",
                                isOver &&
                                    "bg-primary/10 border-primary/30 border-2 border-dashed"
                            )}
                        />
                    )}

                    {/* Show helpful message when column is empty */}
                    {tasks.length === 0 && (
                        <div
                            className={cn(
                                "flex min-h-32 flex-1 items-center justify-center rounded-lg border-2 border-dashed transition-all duration-200",
                                isOver
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-muted-foreground/30 text-muted-foreground"
                            )}
                        >
                            <p className="text-center text-sm">
                                {isOver ? "Drop task here" : "No tasks"}
                            </p>
                        </div>
                    )}
                </div>
            </SortableContext>
        </div>
    );
}
