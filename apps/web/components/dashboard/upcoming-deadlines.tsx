"use client";

import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";

type UpcomingDeadlinesProps = {
    userId: string;
};

export function UpcomingDeadlines({ userId }: UpcomingDeadlinesProps) {
    const { data, isLoading } = useDashboardSummary(userId);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <AlertTriangle className="size-5" />
                        Upcoming Deadlines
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

    const dueThisWeek = data?.taskCounts.dueThisWeek ?? 0;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertTriangle className="size-5" />
                    Upcoming Deadlines
                    {dueThisWeek > 0 && (
                        <span className="ml-auto rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-medium text-orange-500">
                            {dueThisWeek} this week
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
                {dueThisWeek === 0 ? (
                    <DashboardEmptyState
                        message="No upcoming deadlines this week"
                        linkHref="/dashboard/time-manager?view=tasks"
                        linkText="View tasks"
                    />
                ) : (
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4">
                        <span className="text-4xl font-bold">
                            {dueThisWeek}
                        </span>
                        <span className="text-muted-foreground text-sm">
                            task{dueThisWeek !== 1 ? "s" : ""} due this week
                        </span>
                        <Link
                            href="/dashboard/time-manager?view=tasks"
                            className="text-primary mt-2 text-sm hover:underline"
                        >
                            View tasks
                        </Link>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
