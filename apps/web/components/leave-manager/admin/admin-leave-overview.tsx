"use client";

import { useAdminLeaveApplications, useLeaveSettings } from "@/hooks/leaves";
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
    IconCalendarEvent,
    IconCalendarOff,
    IconCheck,
    IconClock,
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
    href,
}: {
    title: string;
    value: string | number;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    href?: string;
}) {
    const content = (
        <Card
            className={
                href ? "cursor-pointer transition-shadow hover:shadow-md" : ""
            }
        >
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

    if (href) {
        return <Link href={href}>{content}</Link>;
    }

    return content;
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

    const isLoading =
        isPendingLoading || isApprovedLoading || isSettingsLoading;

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
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Pending Approvals"
                    value={pendingData?.pages[0]?.totalItemsCount ?? 0}
                    description="Waiting for review"
                    icon={IconClock}
                    href="/dashboard/leave-manager/admin/applications"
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
                    title="Settings"
                    value=""
                    description="Configure leave settings"
                    icon={IconSettings}
                    href="/dashboard/leave-manager/admin/settings"
                />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Link href="/dashboard/leave-manager/admin/applications">
                    <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <IconCalendarEvent className="h-5 w-5" />
                                Manage Applications
                            </CardTitle>
                            <CardDescription>
                                View and manage all leave applications
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>

                <Link href="/dashboard/leave-manager/admin/public-holidays">
                    <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <IconCalendarOff className="h-5 w-5" />
                                Public Holidays
                            </CardTitle>
                            <CardDescription>
                                Manage public holidays for different regions
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>

                <Link href="/dashboard/leave-manager/admin/block-out-dates">
                    <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <IconX className="h-5 w-5" />
                                Block Out Dates
                            </CardTitle>
                            <CardDescription>
                                Manage dates when leave cannot be taken
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </Link>
            </div>
        </div>
    );
}
