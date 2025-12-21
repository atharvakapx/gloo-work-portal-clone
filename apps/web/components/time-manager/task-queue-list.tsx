"use client";

import { useUserTasksForTimeManager } from "@/hooks/users/useUserTasksForTimeManager";
import { useSession } from "@/lib/auth";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import {
    addMonths,
    endOfMonth,
    endOfWeek,
    endOfYear,
    startOfMonth,
    startOfWeek,
    startOfYear,
} from "date-fns";
import DOMPurify from "dompurify";
import { AlertCircle, Calendar, Clock } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type DueDatePeriod =
    | "all"
    | "overdue"
    | "this-week"
    | "this-month"
    | "next-month"
    | "this-year";

export function TaskQueueList() {
    const { data: session } = useSession();
    const userId = session?.user?.id;
    const { data, isLoading, isError } = useUserTasksForTimeManager({
        userId: userId || "",
    });
    const [dueDateFilter, setDueDateFilter] = useState<DueDatePeriod>("all");

    // Filter tasks by due date period (must be before early returns)
    const filteredTasks = useMemo(() => {
        const allUnscheduledTasks = data?.unscheduled ?? [];

        if (dueDateFilter === "all") {
            return allUnscheduledTasks;
        }

        const now = new Date();
        now.setHours(0, 0, 0, 0);

        return allUnscheduledTasks.filter((task) => {
            if (!task.dueDate) {
                // Tasks without due dates are excluded from period filters except "all"
                return false;
            }

            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);

            switch (dueDateFilter) {
                case "overdue":
                    return dueDate < now;

                case "this-week": {
                    const weekStart = startOfWeek(now, { weekStartsOn: 0 }); // Sunday
                    const weekEnd = endOfWeek(now, { weekStartsOn: 0 }); // Saturday
                    return dueDate >= weekStart && dueDate <= weekEnd;
                }

                case "this-month": {
                    const monthStart = startOfMonth(now);
                    const monthEnd = endOfMonth(now);
                    return dueDate >= monthStart && dueDate <= monthEnd;
                }

                case "next-month": {
                    const nextMonth = addMonths(now, 1);
                    const nextMonthStart = startOfMonth(nextMonth);
                    const nextMonthEnd = endOfMonth(nextMonth);
                    return dueDate >= nextMonthStart && dueDate <= nextMonthEnd;
                }

                case "this-year": {
                    const yearStart = startOfYear(now);
                    const yearEnd = endOfYear(now);
                    return dueDate >= yearStart && dueDate <= yearEnd;
                }

                default:
                    return true;
            }
        });
    }, [data?.unscheduled, dueDateFilter]);

    // Sort tasks: urgent first, then by due date (must be before early returns)
    const sortedTasks = useMemo(() => {
        return sortTasksByUrgencyAndDueDate(filteredTasks);
    }, [filteredTasks]);

    // Early returns after all hooks
    if (!userId) return null;

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    const allUnscheduledTasks = data?.unscheduled ?? [];

    if (allUnscheduledTasks.length === 0) {
        return (
            <div className="bg-card border-border rounded-lg border p-6">
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                    <Calendar className="text-muted-foreground size-8" />
                    <p className="text-muted-foreground text-sm">
                        No unscheduled tasks
                    </p>
                    <p className="text-muted-foreground text-xs">
                        All tasks have been scheduled
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-card border-border rounded-lg border">
            <div className="border-border flex items-center justify-between border-b p-4">
                <h3 className="font-semibold">Task Queue</h3>
                <div className="flex items-center gap-3">
                    <Select
                        value={dueDateFilter}
                        onValueChange={(value) =>
                            setDueDateFilter(value as DueDatePeriod)
                        }
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by due date" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Tasks</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                            <SelectItem value="this-week">This Week</SelectItem>
                            <SelectItem value="this-month">
                                This Month
                            </SelectItem>
                            <SelectItem value="next-month">
                                Next Month
                            </SelectItem>
                            <SelectItem value="this-year">This Year</SelectItem>
                        </SelectContent>
                    </Select>
                    <Badge variant="secondary">{sortedTasks.length}</Badge>
                </div>
            </div>
            <div className="max-h-[600px] overflow-y-auto p-4">
                {sortedTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                        <Calendar className="text-muted-foreground size-8" />
                        <p className="text-muted-foreground text-sm">
                            No tasks found
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {dueDateFilter !== "all"
                                ? "Try selecting a different filter"
                                : "All tasks have been scheduled"}
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {sortedTasks.map((task) => {
                            // Validate task has required properties before rendering
                            if (!task.projectId || !task.id) {
                                return null;
                            }

                            return (
                                <div
                                    key={task.id}
                                    className={cn(
                                        "bg-background border-border hover:bg-accent flex flex-col gap-2 rounded-lg border p-4 transition-colors",
                                        // Urgent tasks: primary border accent with primary background tint (matches calendar pattern)
                                        task.isUrgent
                                            ? "border-l-primary bg-primary/10 border-l-4"
                                            : ""
                                    )}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <Link
                                            href={`/dashboard/projects/${task.projectId}/tasks/${task.id}`}
                                            className="text-foreground text-sm font-medium hover:underline"
                                        >
                                            {task.title}
                                        </Link>
                                        {task.isUrgent && (
                                            <AlertCircle className="text-primary size-4 shrink-0" />
                                        )}
                                    </div>
                                    {task.description && (
                                        <div
                                            className="text-muted-foreground prose prose-sm max-h-[3rem] max-w-none overflow-hidden text-xs [&_p]:m-0 [&_p]:line-clamp-2"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(
                                                    task.description
                                                ),
                                            }}
                                        />
                                    )}
                                    <div className="text-muted-foreground flex items-center gap-4 text-xs">
                                        {task.dueDate && (
                                            <div className="flex items-center gap-1">
                                                <Calendar className="size-3" />
                                                <span>
                                                    Due:{" "}
                                                    {formatDate(task.dueDate)}
                                                </span>
                                            </div>
                                        )}
                                        {task.totalTimeMinutes && (
                                            <div className="flex items-center gap-1">
                                                <Clock className="size-3" />
                                                <span>
                                                    {Math.round(
                                                        task.totalTimeMinutes /
                                                            60
                                                    )}{" "}
                                                    hrs
                                                </span>
                                            </div>
                                        )}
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
