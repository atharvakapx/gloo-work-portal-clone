"use client";

import type { DashboardSummary } from "@gloo-work-portal/api-types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Clock } from "lucide-react";
import { useState } from "react";
import { getTabClassName } from "./utils";

type WeeklyHoursSummaryProps = {
    data: DashboardSummary | undefined;
    isLoading: boolean;
};

type ActiveTab = "weekly" | "monthly";

export function WeeklyHoursSummary({
    data,
    isLoading,
}: WeeklyHoursSummaryProps) {
    const [activeTab, setActiveTab] = useState<ActiveTab>("weekly");

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Clock className="size-5" />
                        Hours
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

    const hours =
        activeTab === "weekly" ? data?.weeklyHours : data?.monthlyHours;
    const logged = hours?.logged ?? 0;
    const expected = hours?.expected ?? (activeTab === "weekly" ? 40 : 160);
    const billable = hours?.billable ?? 0;
    const nonBillable = hours?.nonBillable ?? 0;
    const percentage = expected > 0 ? Math.round((logged / expected) * 100) : 0;
    const billablePercent =
        expected > 0 ? Math.min((billable / expected) * 100, 100) : 0;
    const nonBillablePercent =
        expected > 0
            ? Math.min((nonBillable / expected) * 100, 100 - billablePercent)
            : 0;

    const hasBillable = billablePercent > 0;
    const hasNonBillable = nonBillablePercent > 0;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="size-5" />
                    Hours
                    <div className="bg-muted ml-auto flex rounded-lg p-0.5">
                        <button
                            type="button"
                            onClick={() => setActiveTab("weekly")}
                            className={getTabClassName(activeTab === "weekly")}
                        >
                            Weekly
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("monthly")}
                            className={getTabClassName(activeTab === "monthly")}
                        >
                            Monthly
                        </button>
                    </div>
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
                    <div className="bg-muted flex h-3 overflow-hidden rounded-full">
                        {hasBillable && (
                            <div
                                className={`bg-primary h-full transition-all ${
                                    hasNonBillable
                                        ? "rounded-l-full"
                                        : "rounded-full"
                                }`}
                                style={{ width: `${billablePercent}%` }}
                            />
                        )}
                        {hasNonBillable && (
                            <div
                                className={`bg-primary/40 h-full transition-all ${
                                    hasBillable
                                        ? "rounded-r-full"
                                        : "rounded-full"
                                }`}
                                style={{ width: `${nonBillablePercent}%` }}
                            />
                        )}
                    </div>
                    <div className="flex items-center justify-between">
                        <span
                            className={`text-xs ${percentage > 100 ? "text-destructive font-medium" : "text-muted-foreground"}`}
                        >
                            {percentage}% of {activeTab} target
                        </span>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-3 text-xs">
                        <span className="flex items-center gap-1">
                            <span className="bg-primary inline-block size-2 rounded-full" />
                            Billable: {billable.toFixed(1)}h
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="bg-primary/40 inline-block size-2 rounded-full" />
                            Non-billable: {nonBillable.toFixed(1)}h
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
