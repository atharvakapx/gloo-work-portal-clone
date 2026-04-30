"use client";

import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { useUserTasksForTimeManager } from "@/hooks/users/useUserTasksForTimeManager";
import { TIME_MANAGER_COLORS, isDelegatedTask } from "@/lib/calendar";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Calendar as CalendarComponent } from "@gloo-work-portal/ui/components/calendar";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { ToastNotification, cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { format, isSameDay } from "date-fns";
import DOMPurify from "dompurify";
import {
    AlertTriangle,
    Briefcase,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Folder,
    ListTodo,
    Megaphone,
    RefreshCw,
    X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

type DueDatePeriod =
    | "this-week"
    | "this-month"
    | "next-month"
    | "overdue"
    | "this-year";

const DEFAULT_DUE_DATE_FILTER: DueDatePeriod = "this-week";

/**
 * Get category icon
 */
function getCategoryIcon(category: string | undefined) {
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
    category: string | undefined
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

type TaskQueueListProps = {
    userId: string;
};

export function TaskQueueList({ userId }: TaskQueueListProps) {
    const [dueDateFilter, setDueDateFilter] = useState<DueDatePeriod | null>(
        DEFAULT_DUE_DATE_FILTER
    );
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    // Restored on `clearPeriodFilter` so peeking at a period doesn't lose
    // the user's previously-picked date.
    const previousSelectedDateRef = useRef<Date | null>(null);
    const { mutateAsync: updateTask } = useUpdateTask();
    const { resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark";
    const themeKey = isDarkMode ? "dark" : "light";

    const handleMarkComplete = async (taskId: string) => {
        const toast = new ToastNotification("mark-task-complete");
        try {
            toast.loading("Marking task as complete...");
            const response = await updateTask({
                id: taskId,
                status: TASK_STATUS.CLOSED,
            });
            if (!response.success) {
                throw new Error(response.message);
            }
            toast.success("Task marked as complete!");
        } catch {
            toast.error("Failed to mark task as complete");
        }
    };

    // Mutually exclusive filters — exactly one of (dueDatePeriod, startDate) is sent.
    const startDateStr =
        !dueDateFilter && selectedDate
            ? format(selectedDate, "yyyy-MM-dd")
            : undefined;

    const { data, isLoading, isError } = useUserTasksForTimeManager({
        userId,
        startDate: startDateStr,
        dueDatePeriod: dueDateFilter || undefined,
    });

    // Sort tasks: urgent first, then by due date
    const sortedTasks = useMemo(() => {
        if (!data) return [];
        return sortTasksByUrgencyAndDueDate(data);
    }, [data]);

    const handleDateChange = (date: Date) => {
        setSelectedDate(date);
        setDueDateFilter(null);
    };

    const handlePeriodFilterChange = (value: DueDatePeriod) => {
        if (selectedDate) {
            previousSelectedDateRef.current = selectedDate;
        }
        setDueDateFilter(value);
        setSelectedDate(null);
    };

    const clearPeriodFilter = () => {
        setDueDateFilter(null);
        setSelectedDate(previousSelectedDateRef.current ?? new Date());
        previousSelectedDateRef.current = null;
    };

    const goToPreviousDay = () => {
        const base = selectedDate ?? new Date();
        const newDate = new Date(base);
        newDate.setDate(newDate.getDate() - 1);
        handleDateChange(newDate);
    };

    const goToNextDay = () => {
        const base = selectedDate ?? new Date();
        const newDate = new Date(base);
        newDate.setDate(newDate.getDate() + 1);
        handleDateChange(newDate);
    };

    const resetFilters = () => {
        setDueDateFilter(DEFAULT_DUE_DATE_FILTER);
        setSelectedDate(null);
        previousSelectedDateRef.current = null;
    };

    const isToday =
        selectedDate !== null && isSameDay(selectedDate, new Date());

    // Early returns after all hooks
    if (!userId) return null;

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    return (
        <div className="bg-card border-border overflow-hidden rounded-xl border shadow-sm">
            {/* Header */}
            <div className="bg-muted/30 border-border space-y-3 border-b p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-secondary/20 flex size-8 items-center justify-center rounded-lg">
                            <ListTodo size={16} className="text-foreground" />
                        </div>

                        <div className="flex flex-col gap-1">
                            <h3 className="text-foreground font-semibold">
                                Task Queue
                            </h3>
                            {dueDateFilter ? (
                                <p className="text-muted-foreground text-xs">
                                    Filter:{" "}
                                    <span className="font-medium capitalize">
                                        {dueDateFilter.replace("-", " ")}
                                    </span>
                                </p>
                            ) : selectedDate ? (
                                <p className="text-muted-foreground text-xs">
                                    Date: {format(selectedDate, "MMM d, yyyy")}
                                </p>
                            ) : null}
                        </div>
                    </div>
                    <Badge variant="secondary">
                        {sortedTasks.length}{" "}
                        {sortedTasks.length === 1 ? "task" : "tasks"}
                    </Badge>
                </div>

                {/* Date Selector */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                        {!dueDateFilter && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={goToPreviousDay}
                            >
                                <ChevronLeft size={16} />
                            </Button>
                        )}

                        <Popover
                            open={isCalendarOpen}
                            onOpenChange={setIsCalendarOpen}
                        >
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "justify-start text-left font-medium",
                                        !selectedDate && "text-muted-foreground"
                                    )}
                                >
                                    <Calendar className="mr-2 size-4" />
                                    {selectedDate
                                        ? format(
                                              selectedDate,
                                              "EEE, MMM d, yyyy"
                                          )
                                        : "Select a date"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                className="w-auto p-0"
                                align="start"
                            >
                                <CalendarComponent
                                    mode="single"
                                    selected={selectedDate ?? undefined}
                                    onSelect={(date) => {
                                        if (date) {
                                            handleDateChange(date);
                                            setIsCalendarOpen(false);
                                        }
                                    }}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>

                        {!dueDateFilter && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={goToNextDay}
                            >
                                <ChevronRight size={16} />
                            </Button>
                        )}

                        {!dueDateFilter && !isToday && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-primary text-xs"
                                onClick={resetFilters}
                            >
                                Reset filters
                            </Button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative flex items-center gap-1.5">
                            <Select
                                value={dueDateFilter || ""}
                                onValueChange={(value) =>
                                    handlePeriodFilterChange(
                                        value as DueDatePeriod
                                    )
                                }
                            >
                                <SelectTrigger className="w-[140px] shrink-0">
                                    <SelectValue placeholder="Filter by period" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="overdue">
                                        Overdue
                                    </SelectItem>
                                    <SelectItem value="this-week">
                                        This Week
                                    </SelectItem>
                                    <SelectItem value="this-month">
                                        This Month
                                    </SelectItem>
                                    <SelectItem value="next-month">
                                        Next Month
                                    </SelectItem>
                                    <SelectItem value="this-year">
                                        This Year
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {dueDateFilter && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={clearPeriodFilter}
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground h-7 w-7 shrink-0 rounded-md"
                                    title="Clear filter"
                                >
                                    <X size={14} />
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Task List */}
            <div className="max-h-[500px] overflow-y-auto p-4">
                {sortedTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                        <div className="bg-muted flex size-12 items-center justify-center rounded-full">
                            <Calendar className="text-muted-foreground size-6" />
                        </div>
                        <div>
                            <p className="text-foreground text-sm font-medium">
                                {dueDateFilter
                                    ? `No tasks for ${dueDateFilter.replace("-", " ")}`
                                    : "No tasks for this date"}
                            </p>
                            <p className="text-muted-foreground text-xs">
                                {dueDateFilter
                                    ? "Try selecting a different filter or date"
                                    : "Select another date or filter to see tasks"}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {sortedTasks.map((task) => {
                            if (!task.id) {
                                return null;
                            }

                            const isHighPriority = Boolean(task.isUrgent);
                            const isOverdue =
                                !!task.dueDate &&
                                new Date(task.dueDate) <
                                    new Date(
                                        new Date().toISOString().split("T")[0]
                                    );

                            const colorKey = isHighPriority
                                ? "highPriority"
                                : getCategoryColorKey(undefined);
                            const colors =
                                TIME_MANAGER_COLORS[colorKey][themeKey];

                            const isDelegated = isDelegatedTask(task);

                            const taskCard = (
                                <div
                                    className={cn(
                                        "hover:bg-accent/50 flex flex-col gap-2 rounded-lg border border-l-4 p-3 transition-colors",
                                        isHighPriority &&
                                            "ring-destructive/30 ring-1"
                                    )}
                                    style={{
                                        backgroundColor: isHighPriority
                                            ? colors.bgFallback
                                            : undefined,
                                        borderLeftColor: isHighPriority
                                            ? colors.borderFallback
                                            : isOverdue
                                              ? "var(--destructive)"
                                              : "var(--border)",
                                    }}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex min-w-0 flex-col gap-0.5">
                                            <span className="text-foreground text-sm font-medium">
                                                {task.title}
                                            </span>
                                            {isDelegated && (
                                                <span className="text-muted-foreground text-[11px]">
                                                    Assigned by{" "}
                                                    {task.createdBy.name}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            {isHighPriority && (
                                                <Badge
                                                    variant="destructive"
                                                    className="h-5 px-1.5 text-[10px]"
                                                >
                                                    HIGH PRIORITY
                                                </Badge>
                                            )}
                                            {isOverdue && !isHighPriority && (
                                                <Badge
                                                    variant="outline"
                                                    className="text-destructive border-destructive/40 h-5 gap-1 px-1.5 text-[10px]"
                                                >
                                                    <AlertTriangle size={10} />
                                                    OVERDUE
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                    {task.description && (
                                        <div
                                            className="text-muted-foreground line-clamp-2 max-w-[75%] text-xs [&_*]:m-0 [&_*]:inline"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(
                                                    task.description
                                                ),
                                            }}
                                        />
                                    )}
                                    <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                                        {task.dueDate && (
                                            <div
                                                className={cn(
                                                    "flex items-center gap-1",
                                                    isOverdue &&
                                                        "text-destructive font-medium"
                                                )}
                                            >
                                                <Calendar size={12} />
                                                <span>
                                                    Due:{" "}
                                                    {formatDate(task.dueDate)}
                                                </span>
                                            </div>
                                        )}
                                        {task.totalTimeMinutes != null &&
                                            task.totalTimeMinutes > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <Clock size={12} />
                                                    <span>
                                                        {Math.round(
                                                            task.totalTimeMinutes /
                                                                60
                                                        )}
                                                        h logged
                                                    </span>
                                                </div>
                                            )}
                                        <div
                                            className="flex items-center gap-1 rounded px-1.5 py-0.5"
                                            style={{
                                                backgroundColor: `${TIME_MANAGER_COLORS.projects[themeKey].borderFallback}15`,
                                                color: TIME_MANAGER_COLORS
                                                    .projects[themeKey]
                                                    .borderFallback,
                                            }}
                                        >
                                            {getCategoryIcon("projects")}
                                            <span className="font-medium">
                                                Project
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-end pt-1">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-muted-foreground h-7 gap-1.5 text-xs hover:border-green-500 hover:text-green-600"
                                            title="Mark task as complete"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                handleMarkComplete(task.id);
                                            }}
                                        >
                                            <CheckCircle2 size={14} />
                                            Mark Complete
                                        </Button>
                                    </div>
                                </div>
                            );

                            if (task.projectId) {
                                return (
                                    <Link
                                        key={task.id}
                                        href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                                        target="_blank"
                                    >
                                        {taskCard}
                                    </Link>
                                );
                            }

                            return <div key={task.id}>{taskCard}</div>;
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
