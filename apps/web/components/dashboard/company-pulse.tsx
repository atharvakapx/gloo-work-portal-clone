"use client";

import { useAdminDashboardSummary } from "@/hooks/dashboard/useAdminDashboardSummary";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import {
    ArrowDown,
    ArrowUp,
    BarChart3,
    DollarSign,
    Megaphone,
    Minus,
    Target,
    Users,
} from "lucide-react";
import Link from "next/link";

function TrendIcon({ trend }: { trend: "up" | "down" | "neutral" }) {
    if (trend === "up") return <ArrowUp className="size-4 text-green-500" />;
    if (trend === "down") return <ArrowDown className="size-4 text-red-500" />;
    return <Minus className="size-4 text-gray-500" />;
}

function formatCurrency(value: number): string {
    if (Math.abs(value) >= 1000) {
        return `$${(value / 1000).toFixed(1)}k`;
    }
    return `$${value.toFixed(0)}`;
}

export function CompanyPulse() {
    const { data, isLoading } = useAdminDashboardSummary(true);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <BarChart3 className="size-5" />
                        Company Pulse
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
                    <BarChart3 className="size-5" />
                    Company Pulse
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Link href="/dashboard/cashflow">
                        <div className="bg-muted/50 hover:bg-muted flex items-center gap-3 rounded-lg p-4 transition-colors">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <DollarSign className="size-5" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-muted-foreground text-xs font-medium">
                                    Cashflow (This Month)
                                </span>
                                <div className="flex items-center gap-1">
                                    <span className="text-lg font-bold">
                                        {formatCurrency(
                                            data?.cashflow.currentMonthNet ?? 0
                                        )}
                                    </span>
                                    <TrendIcon
                                        trend={
                                            data?.cashflow.trend ?? "neutral"
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </Link>

                    <Link href="/dashboard/leads">
                        <div className="bg-muted/50 hover:bg-muted flex items-center gap-3 rounded-lg p-4 transition-colors">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <Target className="size-5" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-muted-foreground text-xs font-medium">
                                    Lead Pipeline
                                </span>
                                <span className="text-lg font-bold">
                                    {data?.leadPipeline.activeCount ?? 0} active
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {formatCurrency(
                                        data?.leadPipeline.totalValue ?? 0
                                    )}{" "}
                                    value ·{" "}
                                    {data?.leadPipeline.avgCloseRate ?? 0}%
                                    close rate
                                </span>
                            </div>
                        </div>
                    </Link>

                    <Link href="/dashboard/leave-manager">
                        <div className="bg-muted/50 hover:bg-muted flex items-center gap-3 rounded-lg p-4 transition-colors">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <Users className="size-5" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-muted-foreground text-xs font-medium">
                                    Team Availability
                                </span>
                                <span className="text-lg font-bold">
                                    {data?.teamAvailability.onLeaveToday ?? 0}{" "}
                                    on leave today
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {data?.teamAvailability.onLeaveThisWeek ??
                                        0}{" "}
                                    this week ·{" "}
                                    {data?.teamAvailability.totalTeamSize ?? 0}{" "}
                                    total
                                </span>
                            </div>
                        </div>
                    </Link>

                    <Link href="/dashboard/poof">
                        <div className="bg-muted/50 hover:bg-muted flex items-center gap-3 rounded-lg p-4 transition-colors">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <Megaphone className="size-5" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-muted-foreground text-xs font-medium">
                                    Campaigns
                                </span>
                                <span className="text-lg font-bold">
                                    {data?.campaigns.activeCount ?? 0} active
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {formatCurrency(
                                        data?.campaigns.totalPoofValue ?? 0
                                    )}{" "}
                                    POOF value
                                </span>
                            </div>
                        </div>
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}
