"use client";

import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { ListTodo } from "lucide-react";
import Link from "next/link";

type MyTasksOverviewProps = {
    userId: string;
};

const STATUS_CONFIG = [
    {
        key: "inProgress" as const,
        label: "In Progress",
        color: "bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400",
    },
    {
        key: "forReview" as const,
        label: "For Review",
        color: "bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 dark:text-yellow-400",
    },
    {
        key: "blocked" as const,
        label: "Blocked",
        color: "bg-red-500/10 text-red-600 hover:bg-red-500/20 dark:text-red-400",
    },
];

export function MyTasksOverview({ userId }: MyTasksOverviewProps) {
    const { data, isLoading } = useDashboardSummary(userId);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <ListTodo className="size-5" />
                        My Tasks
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

    const taskCounts = data?.taskCounts;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <ListTodo className="size-5" />
                    My Tasks
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 items-center">
                <div className="grid w-full grid-cols-3 gap-3">
                    {STATUS_CONFIG.map((status) => (
                        <Link
                            key={status.key}
                            href="/dashboard/time-manager?view=tasks"
                            className={`flex flex-col items-center gap-1 rounded-lg p-3 transition-colors ${status.color}`}
                        >
                            <span className="text-2xl font-bold">
                                {taskCounts?.[status.key] ?? 0}
                            </span>
                            <span className="text-center text-xs font-medium">
                                {status.label}
                            </span>
                        </Link>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
