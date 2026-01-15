"use client";

import { useProjectTimeStats } from "@/hooks/projects/useProjectTimeStats";
import type { MemberTimeStats } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { Clock, Target, TrendingDown, TrendingUp, Users } from "lucide-react";

type ProjectTimeStatsProps = {
    projectId: string;
};

/**
 * Format hours for display
 */
function formatHours(hours: number): string {
    if (hours === 0) return "0h";
    if (hours < 1) {
        return `${Math.round(hours * 60)}min`;
    }
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}min`;
}

/**
 * Format delta for display with sign
 */
function formatDelta(delta: number): string {
    const prefix = delta > 0 ? "+" : "";
    return `${prefix}${formatHours(Math.abs(delta))}`;
}

/**
 * Calculate delta percentage
 */
function getDeltaPercent(estimated: number, delta: number): number {
    if (estimated === 0) return 0;
    return Math.round((delta / estimated) * 100);
}

/**
 * Get badge variant based on delta
 */
function getDeltaBadgeVariant(
    delta: number
): "default" | "secondary" | "destructive" | "outline" {
    if (delta === 0) return "secondary";
    if (delta > 0) return "destructive"; // Over budget
    return "default"; // Under budget (good)
}

/**
 * Stat card component for project totals
 */
function StatCard({
    label,
    value,
    icon,
    variant = "default",
}: {
    label: string;
    value: string;
    icon: React.ReactNode;
    variant?: "default" | "success" | "warning" | "danger";
}) {
    const variantClasses = {
        default: "bg-card",
        success: "bg-green-500/10 border-green-500/30",
        warning: "bg-amber-500/10 border-amber-500/30",
        danger: "bg-red-500/10 border-red-500/30",
    };

    return (
        <div
            className={`border-border flex flex-col gap-2 rounded-lg border p-4 ${variantClasses[variant]}`}
        >
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
                {icon}
                <span>{label}</span>
            </div>
            <span className="text-foreground text-2xl font-bold">{value}</span>
        </div>
    );
}

/**
 * Delta badge component
 */
function DeltaBadge({
    delta,
    estimated,
}: {
    delta: number;
    estimated: number;
}) {
    const percent = getDeltaPercent(estimated, delta);
    const variant = getDeltaBadgeVariant(delta);

    if (delta === 0) {
        return (
            <Badge variant="secondary" className="text-xs">
                On Track
            </Badge>
        );
    }

    const Icon = delta > 0 ? TrendingUp : TrendingDown;
    const label =
        delta > 0
            ? `${formatDelta(delta)} (${percent}% over)`
            : `${formatDelta(delta)} (${Math.abs(percent)}% under)`;

    return (
        <Badge variant={variant} className="flex items-center gap-1 text-xs">
            <Icon size={12} />
            {label}
        </Badge>
    );
}

/**
 * Member time row component
 */
function MemberTimeRow({ member }: { member: MemberTimeStats }) {
    return (
        <div className="bg-muted/30 flex items-center justify-between rounded-lg p-3">
            <div className="flex items-center gap-3">
                <div className="bg-primary/20 text-primary flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium">
                    {member.userName.charAt(0).toUpperCase()}
                </div>
                <span className="text-foreground font-medium">
                    {member.userName}
                </span>
            </div>

            <div className="flex items-center gap-4 text-sm">
                <div className="text-muted-foreground">
                    <span className="font-medium">Est:</span>{" "}
                    {formatHours(member.estimated.total)}
                    <span className="ml-1 text-xs">
                        ({formatHours(member.estimated.billable)} B /{" "}
                        {formatHours(member.estimated.nonBillable)} NB)
                    </span>
                </div>
                <div className="text-foreground">
                    <span className="font-medium">Actual:</span>{" "}
                    {formatHours(member.actual.total)}
                </div>
                <DeltaBadge
                    delta={member.delta}
                    estimated={member.estimated.total}
                />
            </div>
        </div>
    );
}

/**
 * Loading skeleton for time stats
 */
function TimeStatsSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
                <div className="mb-6 grid grid-cols-3 gap-4">
                    <Skeleton className="h-24 rounded-lg" />
                    <Skeleton className="h-24 rounded-lg" />
                    <Skeleton className="h-24 rounded-lg" />
                </div>
                <Skeleton className="mb-4 h-4 w-32" />
                <div className="space-y-2">
                    <Skeleton className="h-14 rounded-lg" />
                    <Skeleton className="h-14 rounded-lg" />
                </div>
            </CardContent>
        </Card>
    );
}

export function ProjectTimeStats({ projectId }: ProjectTimeStatsProps) {
    const { data, isLoading, isError } = useProjectTimeStats(projectId);

    if (isLoading) {
        return <TimeStatsSkeleton />;
    }

    if (isError || !data) {
        return null; // Silently fail - user might not have access
    }

    const { projectTotal, byMember } = data;

    // Determine variant for delta card
    const deltaVariant =
        projectTotal.delta === 0
            ? "default"
            : projectTotal.delta > 0
              ? "danger"
              : "success";

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock size={20} className="text-primary" />
                    Time Tracking
                </CardTitle>
                <CardDescription>
                    Track estimated vs actual time spent on this project
                </CardDescription>
            </CardHeader>
            <CardContent>
                {/* Project Totals */}
                <div className="mb-6 grid grid-cols-3 gap-4">
                    <StatCard
                        label="Estimated"
                        value={formatHours(projectTotal.estimatedHours)}
                        icon={<Target size={16} />}
                    />
                    <StatCard
                        label="Actual"
                        value={formatHours(projectTotal.actualHours)}
                        icon={<Clock size={16} />}
                    />
                    <StatCard
                        label="Delta"
                        value={formatDelta(projectTotal.delta)}
                        icon={
                            projectTotal.delta > 0 ? (
                                <TrendingUp size={16} />
                            ) : (
                                <TrendingDown size={16} />
                            )
                        }
                        variant={deltaVariant}
                    />
                </div>

                {/* Per-Member Breakdown */}
                {byMember.length > 0 && (
                    <div className="border-border border-t pt-4">
                        <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-medium">
                            <Users
                                size={16}
                                className="text-muted-foreground"
                            />
                            Team Performance
                        </h4>
                        <div className="space-y-2">
                            {byMember.map((member) => (
                                <MemberTimeRow
                                    key={member.userId}
                                    member={member}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
