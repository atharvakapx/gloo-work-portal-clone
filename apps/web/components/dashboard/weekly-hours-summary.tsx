"use client";

import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Clock } from "lucide-react";

type WeeklyHoursSummaryProps = {
    userId: string;
};

export function WeeklyHoursSummary({ userId }: WeeklyHoursSummaryProps) {
    const { data, isLoading } = useDashboardSummary(userId);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Clock className="size-5" />
                        Weekly Hours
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

    const logged = data?.weeklyHours.logged ?? 0;
    const expected = data?.weeklyHours.expected ?? 40;
    const percentage =
        expected > 0 ? Math.min(Math.round((logged / expected) * 100), 100) : 0;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="size-5" />
                    Weekly Hours
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
                <div className="flex flex-1 flex-col justify-between gap-3">
                    <div className="flex items-baseline justify-between tabular-nums">
                        <span className="text-2xl font-bold">
                            {logged.toFixed(1)}
                        </span>
                        <span className="text-muted-foreground text-sm">
                            / {expected} hrs
                        </span>
                    </div>
                    <div className="bg-muted h-3 overflow-hidden rounded-full">
                        <div
                            className="bg-primary h-full origin-left rounded-full transition-transform"
                            style={{ transform: `scaleX(${percentage / 100})` }}
                        />
                    </div>
                    <span className="text-muted-foreground text-xs">
                        {percentage}% of weekly target
                    </span>
                </div>
            </CardContent>
        </Card>
    );
}
