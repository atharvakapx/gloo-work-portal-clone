"use client";

import { useUserTasksForTimeManager } from "@/hooks/users/useUserTasksForTimeManager";
import { useSession } from "@/lib/auth";
import { TIME_MANAGER_COLORS } from "@/lib/calendar";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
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
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { format, isSameDay } from "date-fns";
import DOMPurify from "dompurify";
import {
    AlertCircle,
    Briefcase,
    Calendar,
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
import { useMemo, useState } from "react";

type DueDatePeriod = "this-week" | "this-month" | "next-month";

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

export function TaskQueueList() {
    const { data: session } = useSession();
    const userId = session?.user?.id;
    const [dueDateFilter, setDueDateFilter] = useState<DueDatePeriod | null>(
        null
    );
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const { resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark";
    const themeKey = isDarkMode ? "dark" : "light";

    // Format selected date as YYYY-MM-DD for API
    // Only use startDate if no period filter is active
    const startDateStr = dueDateFilter
        ? undefined
        : format(selectedDate, "yyyy-MM-dd");

    const { data, isLoading, isError } = useUserTasksForTimeManager({
        userId: userId || "",
        startDate: startDateStr,
        dueDatePeriod: dueDateFilter || undefined,
    });

    // Sort tasks: urgent first, then by due date
    const sortedTasks = useMemo(() => {
        if (!data) return [];
        return sortTasksByUrgencyAndDueDate(data);
    }, [data]);

    // Handle date selection - clear period filter when date is selected
    const handleDateChange = (date: Date) => {
        setSelectedDate(date);
        setDueDateFilter(null);
    };

    // Handle period filter selection - clear date filter when period is selected
    const handlePeriodFilterChange = (value: DueDatePeriod) => {
        setDueDateFilter(value);
        // Reset to today when period filter is applied
        setSelectedDate(new Date());
    };

    // Navigate to previous day
    const goToPreviousDay = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() - 1);
        handleDateChange(newDate);
    };

    // Navigate to next day
    const goToNextDay = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() + 1);
        handleDateChange(newDate);
    };

    // Go to today
    const goToToday = () => {
        handleDateChange(new Date());
    };

    const isToday = isSameDay(selectedDate, new Date());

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
                            <ListTodo
                                size={16}
                                className="text-secondary-foreground"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <h3 className="text-foreground font-semibold">
                                Task Queue
                            </h3>
                            {dueDateFilter && (
                                <p className="text-muted-foreground text-xs">
                                    Filter:{" "}
                                    <span className="font-medium capitalize">
                                        {dueDateFilter.replace("-", " ")}
                                    </span>
                                </p>
                            )}
                            {!dueDateFilter && (
                                <p className="text-muted-foreground text-xs">
                                    Date: {format(selectedDate, "MMM d, yyyy")}
                                </p>
                            )}
                        </div>
                    </div>
                    <Badge
                        variant="secondary"
                        className="bg-secondary/20 text-secondary-foreground border-0 px-3 py-1"
                    >
                        {sortedTasks.length}{" "}
                        {sortedTasks.length === 1 ? "task" : "tasks"}
                    </Badge>
                </div>

                {/* Date Selector */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={goToPreviousDay}
                        >
                            <ChevronLeft size={16} />
                        </Button>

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
                                    {format(selectedDate, "EEE, MMM d, yyyy")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                className="w-auto p-0"
                                align="start"
                            >
                                <CalendarComponent
                                    mode="single"
                                    selected={selectedDate}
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

                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={goToNextDay}
                        >
                            <ChevronRight size={16} />
                        </Button>

                        {!isToday && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-primary text-xs"
                                onClick={goToToday}
                            >
                                Today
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
                                    <SelectItem value="this-week">
                                        This Week
                                    </SelectItem>
                                    <SelectItem value="this-month">
                                        This Month
                                    </SelectItem>
                                    <SelectItem value="next-month">
                                        Next Month
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {dueDateFilter && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setDueDateFilter(null)}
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
                            // Validate task has required properties before rendering
                            if (!task.projectId || !task.id) {
                                return null;
                            }

                            const colorKey = task.isUrgent
                                ? "highPriority"
                                : getCategoryColorKey(undefined);
                            const colors =
                                TIME_MANAGER_COLORS[colorKey][themeKey];

                            return (
                                <div
                                    key={task.id}
                                    className={cn(
                                        "hover:bg-accent/50 flex flex-col gap-2 rounded-lg border-l-4 p-3 transition-colors"
                                    )}
                                    style={{
                                        backgroundColor: task.isUrgent
                                            ? colors.bgFallback
                                            : undefined,
                                        borderLeftColor: task.isUrgent
                                            ? colors.borderFallback
                                            : "var(--border)",
                                    }}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <Link
                                            href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                                            target="_blank"
                                            className="text-foreground text-sm font-medium hover:underline"
                                        >
                                            {task.title}
                                        </Link>
                                        {task.isUrgent && (
                                            <AlertCircle
                                                size={14}
                                                className="text-primary shrink-0"
                                            />
                                        )}
                                    </div>
                                    {task.description && (
                                        <div
                                            className="text-muted-foreground prose prose-sm max-h-[2.5rem] max-w-none overflow-hidden text-xs [&_p]:m-0 [&_p]:line-clamp-2"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(
                                                    task.description
                                                ),
                                            }}
                                        />
                                    )}
                                    <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                                        {task.dueDate && (
                                            <div className="flex items-center gap-1">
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
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
