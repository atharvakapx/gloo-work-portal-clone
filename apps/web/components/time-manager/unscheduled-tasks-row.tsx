"use client";

import type { TimeEntry } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Clock, GripVertical, Folder, AlertCircle } from "lucide-react";
import type { RefObject } from "react";
import { useMemo } from "react";

type UnscheduledTasksRowProps = {
    entries: TimeEntry[];
    containerRef: RefObject<HTMLDivElement | null>;
};

/**
 * Format duration for display
 */
function formatDuration(hours: string | number): string {
    const h = typeof hours === "string" ? parseFloat(hours) : hours;
    if (h < 1) {
        return `${Math.round(h * 60)}m`;
    }
    const hrs = Math.floor(h);
    const mins = Math.round((h - hrs) * 60);
    if (mins === 0) return `${hrs}h`;
    return `${hrs}h ${mins}m`;
}

/**
 * Get category styling
 */
function getCategoryStyles(category: string, isHighPriority: boolean): string {
    if (isHighPriority) {
        return "border-l-primary bg-primary/5 hover:bg-primary/10";
    }
    switch (category) {
        case "projects":
            return "hover:bg-accent";
        case "retainers":
            return "hover:bg-accent";
        case "pitch":
            return "hover:bg-accent";
        case "administrative":
            return "hover:bg-accent";
        default:
            return "hover:bg-accent";
    }
}

export function UnscheduledTasksRow({
    entries,
    containerRef,
}: UnscheduledTasksRowProps) {
    // Filter to only show unscheduled entries
    const unscheduledEntries = useMemo(() => {
        return entries.filter((entry) => entry.isUnscheduled);
    }, [entries]);

    if (unscheduledEntries.length === 0) {
        return null;
    }

    return (
        <div className="bg-card border-border mb-4 rounded-lg border">
            {/* Header */}
            <div className="border-border flex items-center justify-between border-b px-4 py-3">
                <div className="flex items-center gap-2">
                    <Clock size={16} className="text-muted-foreground" />
                    <h3 className="text-foreground text-sm font-semibold">
                        No Time Slot
                    </h3>
                    <Badge variant="secondary" className="ml-1">
                        {unscheduledEntries.length}
                    </Badge>
                </div>
                <span className="text-muted-foreground text-xs">
                    Drag to schedule on calendar
                </span>
            </div>

            {/* Draggable items container */}
            <div ref={containerRef} className="p-4">
                <div className="flex flex-wrap gap-2">
                    {unscheduledEntries.map((entry) => (
                        <div
                            key={entry.id}
                            data-event="true"
                            data-entry-id={entry.id}
                            data-duration={entry.durationInHours}
                            data-title={entry.title}
                            data-task-id={entry.task?.id || ""}
                            data-task-due-date={entry.task?.dueDate || ""}
                            className={cn(
                                "bg-background border-border group flex cursor-grab items-center gap-3 rounded-lg border px-3 py-2.5 transition-all",
                                "active:cursor-grabbing active:shadow-md",
                                "border-l-4",
                                getCategoryStyles(
                                    entry.category,
                                    entry.isHighPriority ?? false
                                )
                            )}
                        >
                            <GripVertical
                                size={14}
                                className="text-muted-foreground shrink-0 opacity-50 transition-opacity group-hover:opacity-100"
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <div className="flex items-center gap-2">
                                    <span className="text-foreground max-w-[180px] truncate text-sm font-medium">
                                        {entry.title}
                                    </span>
                                    {entry.isHighPriority && (
                                        <AlertCircle
                                            size={12}
                                            className="text-primary shrink-0"
                                        />
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className="text-muted-foreground h-5 border-0 bg-transparent px-0 text-xs font-normal"
                                    >
                                        <Clock size={10} className="mr-1" />
                                        {formatDuration(entry.durationInHours)}
                                    </Badge>
                                    {entry.project && (
                                        <Badge
                                            variant="secondary"
                                            className="h-5 max-w-[120px] truncate px-1.5 text-[10px] font-normal"
                                        >
                                            <Folder
                                                size={10}
                                                className="mr-1 shrink-0"
                                            />
                                            {entry.project.title}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
