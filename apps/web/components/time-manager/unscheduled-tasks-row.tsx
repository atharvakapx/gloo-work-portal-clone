"use client";

import { TIME_MANAGER_COLORS, isDelegatedTimeEntry } from "@/lib/calendar";
import type { TimeEntry } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import {
    formatDateShort,
    formatToLocalDateString,
} from "@gloo-work-portal/utils/date";
import {
    AlertCircle,
    Briefcase,
    CalendarDays,
    Clock,
    Folder,
    GripVertical,
    Megaphone,
    RefreshCw,
} from "lucide-react";
import { useTheme } from "next-themes";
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

// Parse a YYYY-MM-DD string as a local calendar date. Mirrors the convention
// in time-manager-calendar.tsx — `new Date("2026-05-20")` parses as UTC
// midnight, which shifts the rendered day by one in negative-UTC zones.
function parseDueDateLocal(dateStr: string): Date {
    const [y, m, d] = dateStr.split("T")[0].split("-").map(Number);
    return new Date(y, m - 1, d);
}

/**
 * Get category icon
 */
function getCategoryIcon(category: string) {
    switch (category) {
        case "projects":
            return <Folder size={12} />;
        case "retainers":
            return <RefreshCw size={12} />;
        case "pitch":
            return <Megaphone size={12} />;
        case "administrative":
            return <Briefcase size={12} />;
        default:
            return <Folder size={12} />;
    }
}

/**
 * Get category color key
 */
function getCategoryColorKey(
    category: string
): keyof typeof TIME_MANAGER_COLORS {
    switch (category) {
        case "projects":
            return "projects";
        case "retainers":
            return "retainers";
        case "pitch":
            return "pitch";
        case "administrative":
            return "administrative";
        default:
            return "projects";
    }
}

export function UnscheduledTasksRow({
    entries,
    containerRef,
}: UnscheduledTasksRowProps) {
    const { resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark";

    // Recomputed each render so overdue styling rolls over at local midnight.
    const todayStr = formatToLocalDateString(new Date());

    // Filter to only show unscheduled entries, sorted to surface the most
    // pressing work: urgent first, then earliest due date, with undated tiles
    // last. dueDate is stored as YYYY-MM-DD so string compare = chronological.
    const unscheduledEntries = useMemo(() => {
        const unscheduled = entries.filter((entry) => entry.isUnscheduled);
        return unscheduled.sort((a, b) => {
            if (a.isHighPriority !== b.isHighPriority) {
                return a.isHighPriority ? -1 : 1;
            }
            const aDate = a.task?.dueDate ?? null;
            const bDate = b.task?.dueDate ?? null;
            if (!aDate && !bDate) return 0;
            if (!aDate) return 1;
            if (!bDate) return -1;
            if (aDate < bDate) return -1;
            if (aDate > bDate) return 1;
            return 0;
        });
    }, [entries]);

    if (unscheduledEntries.length === 0) {
        return null;
    }

    const themeKey = isDarkMode ? "dark" : "light";

    return (
        <div className="bg-card border-border mb-4 overflow-hidden rounded-xl border shadow-sm">
            {/* Header */}
            <div className="bg-muted/30 border-border flex items-center justify-between border-b px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 flex size-8 items-center justify-center rounded-lg">
                        <Clock size={16} className="text-primary" />
                    </div>
                    <div>
                        <h3 className="text-foreground text-sm font-semibold">
                            No Time Slot
                        </h3>
                        <p className="text-muted-foreground text-xs">
                            Drag to schedule on calendar
                        </p>
                    </div>
                </div>
                <Badge
                    variant="secondary"
                    className="bg-primary/10 text-primary border-0 px-3 py-1"
                >
                    {unscheduledEntries.length}{" "}
                    {unscheduledEntries.length === 1 ? "item" : "items"}
                </Badge>
            </div>

            {/* Draggable items container */}
            <div ref={containerRef} className="p-4">
                <div className="flex flex-wrap gap-3">
                    {unscheduledEntries.map((entry) => {
                        const colorKey = entry.isHighPriority
                            ? "highPriority"
                            : getCategoryColorKey(entry.category);
                        const colors = TIME_MANAGER_COLORS[colorKey][themeKey];
                        const isDelegated = isDelegatedTimeEntry(entry);
                        const dueDate = entry.task?.dueDate;
                        const isOverdue = !!dueDate && dueDate < todayStr;
                        const dueLabel = dueDate
                            ? formatDateShort(parseDueDateLocal(dueDate))
                            : null;

                        return (
                            <div
                                key={entry.id}
                                data-event="true"
                                data-entry-id={entry.id}
                                data-duration={entry.durationInHours}
                                data-title={entry.title}
                                data-task-id={entry.task?.id || ""}
                                data-task-due-date={entry.task?.dueDate || ""}
                                className={cn(
                                    "group flex cursor-grab items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 transition-all",
                                    "hover:shadow-md active:cursor-grabbing active:shadow-lg",
                                    "min-w-[200px] max-w-[280px]"
                                )}
                                style={{
                                    backgroundColor: colors.bgFallback,
                                    borderLeftColor: colors.borderFallback,
                                }}
                            >
                                <GripVertical
                                    size={14}
                                    className="shrink-0 opacity-40 transition-opacity group-hover:opacity-100"
                                    style={{ color: colors.borderFallback }}
                                />
                                <div className="flex min-w-0 flex-1 flex-col gap-1">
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
                                    {isDelegated && (
                                        <span className="text-muted-foreground truncate text-[10px]">
                                            Assigned by {entry.createdBy.name}
                                        </span>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="flex items-center gap-1 text-xs"
                                            style={{
                                                color: colors.borderFallback,
                                            }}
                                        >
                                            <Clock size={10} />
                                            <span className="font-medium">
                                                {formatDuration(
                                                    entry.durationInHours
                                                )}
                                            </span>
                                        </div>
                                        {entry.project && (
                                            <div
                                                className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px]"
                                                style={{
                                                    backgroundColor: `${colors.borderFallback}20`,
                                                    color: colors.borderFallback,
                                                }}
                                            >
                                                {getCategoryIcon(
                                                    entry.category
                                                )}
                                                <span className="max-w-[80px] truncate font-medium">
                                                    {entry.project.title}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    {dueLabel && (
                                        <div
                                            aria-label={`${isOverdue ? "Overdue, due" : "Due"} ${dueLabel}`}
                                            className={cn(
                                                "flex items-center gap-1 text-[10px] font-medium",
                                                isOverdue
                                                    ? "text-destructive"
                                                    : "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarDays
                                                size={10}
                                                aria-hidden="true"
                                            />
                                            <span className="whitespace-nowrap">
                                                {dueLabel}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
