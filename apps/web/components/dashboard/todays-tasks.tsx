"use client";

import { useUserTimeEntries } from "@/hooks/users/useUserTimeEntries";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { TIME_ENTRY_TYPES } from "@gloo-work-portal/constants/db";
import { formatDateOnly } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { Calendar, Clock } from "lucide-react";
import Link from "next/link";

type TodaysTasksProps = {
    userId: string;
};

export function TodaysTasks({ userId }: TodaysTasksProps) {
    const { data, isLoading } = useUserTimeEntries({ userId });

    const today = formatDateOnly(new Date());

    const todaysTasks =
        data?.entries?.filter((entry) => {
            const entryDate = entry.date?.split("T")[0];
            return (
                entryDate === today &&
                (entry.type === TIME_ENTRY_TYPES.TASK ||
                    entry.type === TIME_ENTRY_TYPES.TIME_BLOCK)
            );
        }) ?? [];

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Calendar className="size-5" />
                        Today&apos;s Tasks
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading…
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Calendar className="size-5" />
                    Today&apos;s Tasks
                    {todaysTasks.length > 0 && (
                        <span className="bg-primary/10 text-primary ml-auto rounded-full px-2 py-0.5 text-xs font-medium">
                            {todaysTasks.length}
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {todaysTasks.length === 0 ? (
                    <DashboardEmptyState
                        message="No tasks scheduled for today"
                        linkHref="/dashboard/time-manager"
                        linkText="Log time"
                    />
                ) : (
                    <div className="flex flex-col gap-2">
                        {todaysTasks.slice(0, 5).map((task) => (
                            <div
                                key={task.id}
                                className="bg-muted/50 hover:bg-muted flex items-center justify-between rounded-lg p-3 transition-colors"
                            >
                                <div className="flex flex-col gap-1">
                                    <span className="text-foreground text-sm font-medium">
                                        {task.title}
                                    </span>
                                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                        <Clock className="size-3" />
                                        <span>
                                            {task.startTime?.slice(0, 5)} -{" "}
                                            {task.endTime?.slice(0, 5)}
                                        </span>
                                        {task.project && (
                                            <>
                                                <span>•</span>
                                                <span>
                                                    {task.project.title}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                        task.status === "confirmed"
                                            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                                            : task.status === "draft"
                                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                                              : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                    }`}
                                >
                                    {Capitalize(task.status)}
                                </span>
                            </div>
                        ))}
                        {todaysTasks.length > 5 && (
                            <Link
                                href="/dashboard/time-manager"
                                className="text-primary mt-2 text-center text-sm hover:underline"
                            >
                                View all {todaysTasks.length} tasks
                            </Link>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
