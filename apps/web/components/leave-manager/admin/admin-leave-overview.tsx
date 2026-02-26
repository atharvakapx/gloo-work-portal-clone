"use client";

import {
    useAdminLeaveApplications,
    useCompanyLeaveSummary,
    useLeaveSettings,
} from "@/hooks/leaves";
import { LEAVE_APPLICATION_STATUS } from "@gloo-work-portal/constants/db";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@gloo-work-portal/ui/components/table";
import {
    IconCalendarEvent,
    IconCalendarOff,
    IconCheck,
    IconChevronRight,
    IconClock,
    IconClockPause,
    IconMinus,
    IconSettings,
    IconUsers,
    IconX,
} from "@tabler/icons-react";
import Link from "next/link";

function StatCard({
    title,
    value,
    description,
    icon: Icon,
}: {
    title: string;
    value: string | number;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}) {
    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-muted-foreground text-xs">{description}</p>
            </CardContent>
        </Card>
    );
}

function QuickLinkCard({
    title,
    description,
    icon: Icon,
    href,
}: {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string; size?: number }>;
    href: string;
}) {
    return (
        <Link href={href}>
            <Card className="hover:border-primary/40 group h-full cursor-pointer transition-all hover:shadow-md">
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                            <Icon className="h-5 w-5" />
                            {title}
                        </span>
                        <IconChevronRight className="text-muted-foreground h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
            </Card>
        </Link>
    );
}

function StatCardSkeleton() {
    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="mb-2 h-8 w-12" />
                <Skeleton className="h-3 w-32" />
            </CardContent>
        </Card>
    );
}

export function AdminLeaveOverview() {
    const { data: pendingData, isLoading: isPendingLoading } =
        useAdminLeaveApplications({
            status: LEAVE_APPLICATION_STATUS.PENDING,
        });

    const { data: approvedData, isLoading: isApprovedLoading } =
        useAdminLeaveApplications({
            status: LEAVE_APPLICATION_STATUS.APPROVED,
            year: new Date().getFullYear(),
        });

    const { data: settings, isLoading: isSettingsLoading } = useLeaveSettings();

    const { data: companySummary, isLoading: isSummaryLoading } =
        useCompanyLeaveSummary({ year: new Date().getFullYear() });

    const isLoading =
        isPendingLoading ||
        isApprovedLoading ||
        isSettingsLoading ||
        isSummaryLoading;

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                    <StatCardSkeleton />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Stats Row */}
            <div>
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                    Overview
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Pending Approvals"
                        value={pendingData?.pages[0]?.totalItemsCount ?? 0}
                        description="Waiting for review"
                        icon={IconClock}
                    />
                    <StatCard
                        title="Approved This Year"
                        value={approvedData?.pages[0]?.totalItemsCount ?? 0}
                        description={`Year ${new Date().getFullYear()}`}
                        icon={IconCheck}
                    />
                    <StatCard
                        title="Max Concurrent"
                        value={settings?.maxConcurrentLeaves ?? 3}
                        description="Leave limit per day"
                        icon={IconUsers}
                    />
                    <StatCard
                        title="Total Quota"
                        value={`${companySummary?.totalQuotaDays ?? "0"} days`}
                        description={`All users in ${new Date().getFullYear()}`}
                        icon={IconUsers}
                    />
                </div>
            </div>

            {/* Company Summary Row */}
            <div>
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                    Company Leave Summary
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                    <StatCard
                        title="Total Used"
                        value={`${companySummary?.totalUsedDays ?? "0"} days`}
                        description={`Approved leaves in ${new Date().getFullYear()}`}
                        icon={IconCheck}
                    />
                    <StatCard
                        title="Total Pending"
                        value={`${companySummary?.totalPendingDays ?? "0"} days`}
                        description="Awaiting approval"
                        icon={IconClockPause}
                    />
                    <StatCard
                        title="Total Unused"
                        value={`${companySummary?.totalUnusedDays ?? "0"} days`}
                        description={`Remaining quota in ${new Date().getFullYear()}`}
                        icon={IconMinus}
                    />
                </div>
            </div>

            {/* Quick Links */}
            <div>
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                    Quick Links
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <QuickLinkCard
                        title="Applications"
                        description="View and manage all leave applications"
                        icon={IconCalendarEvent}
                        href="/dashboard/leave-manager/admin/applications"
                    />
                    <QuickLinkCard
                        title="Public Holidays"
                        description="Manage public holidays for different regions"
                        icon={IconCalendarOff}
                        href="/dashboard/leave-manager/admin/public-holidays"
                    />
                    <QuickLinkCard
                        title="Block Out Dates"
                        description="Manage dates when leave cannot be taken"
                        icon={IconX}
                        href="/dashboard/leave-manager/admin/block-out-dates"
                    />
                    <QuickLinkCard
                        title="Settings"
                        description="Configure leave settings"
                        icon={IconSettings}
                        href="/dashboard/leave-manager/admin/settings"
                    />
                </div>
            </div>

            {/* Per-User Breakdown */}
            {companySummary?.perUserBreakdown &&
                companySummary.perUserBreakdown.length > 0 && (
                    <div>
                        <h2 className="text-muted-foreground mb-3 text-xs font-semibold uppercase tracking-wide">
                            Per-User Breakdown
                        </h2>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <IconUsers className="h-5 w-5" />
                                    Individual Leave Usage
                                </CardTitle>
                                <CardDescription>
                                    Leave usage for {new Date().getFullYear()}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead className="text-right">
                                                Used (days)
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Pending (days)
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {companySummary.perUserBreakdown.map(
                                            (user) => (
                                                <TableRow key={user.userId}>
                                                    <TableCell className="font-medium">
                                                        {user.userName ||
                                                            "Unknown"}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        {user.usedDays}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        {user.pendingDays}
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                )}
        </div>
    );
}
