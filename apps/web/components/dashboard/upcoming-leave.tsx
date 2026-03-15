"use client";

import { useLeaveApplications } from "@/hooks/leaves/useLeaveApplications";
import type { DashboardSummary } from "@gloo-work-portal/api-types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { LEAVE_APPLICATION_STATUS } from "@gloo-work-portal/constants/db";
import { formatDateOnly } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { CalendarDays, Users } from "lucide-react";
import Link from "next/link";

type UpcomingLeaveProps = {
    userId: string;
    teamAvailability?: DashboardSummary["teamAvailability"];
};

export function UpcomingLeave({
    userId,
    teamAvailability,
}: UpcomingLeaveProps) {
    const { data, isLoading } = useLeaveApplications({
        userId,
        status: LEAVE_APPLICATION_STATUS.APPROVED,
        limit: "10",
    });

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <CalendarDays className="size-5" />
                        Upcoming Leave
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingLeaves =
        data?.applications?.filter((leave) => {
            const startDate = new Date(leave.startDate);
            startDate.setHours(0, 0, 0, 0);
            return startDate >= today;
        }) ?? [];

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <CalendarDays className="size-5" />
                    Upcoming Leave
                    {upcomingLeaves.length > 0 && (
                        <span className="ml-auto rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500">
                            {upcomingLeaves.length}
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {teamAvailability && (
                    <>
                        <div className="bg-muted/50 flex items-center gap-3 rounded-lg p-3">
                            <Users className="text-muted-foreground size-4 shrink-0" />
                            <div className="text-sm">
                                <span className="font-medium">
                                    {teamAvailability.onLeaveToday} on leave
                                    today
                                </span>
                                <span className="text-muted-foreground">
                                    {" · "}
                                    {teamAvailability.onLeaveThisWeek} this week
                                    {" · "}
                                    {teamAvailability.totalTeamSize} total
                                </span>
                            </div>
                        </div>
                        <Separator className="my-3" />
                    </>
                )}
                {upcomingLeaves.length === 0 ? (
                    <DashboardEmptyState
                        message="No upcoming leave scheduled"
                        linkHref="/dashboard/leave-manager"
                        linkText="Apply for leave"
                    />
                ) : (
                    <div className="flex flex-col gap-2">
                        {upcomingLeaves.slice(0, 5).map((leave) => (
                            <div
                                key={leave.id}
                                className="bg-muted/50 hover:bg-muted flex items-center justify-between rounded-lg p-3 transition-colors"
                            >
                                <div className="flex flex-col gap-1">
                                    <span className="text-foreground text-sm font-medium">
                                        {Capitalize(leave.leaveType)}
                                    </span>
                                    <div className="text-muted-foreground text-xs">
                                        {formatDateOnly(
                                            new Date(leave.startDate)
                                        )}
                                        {leave.endDate &&
                                            leave.endDate !== leave.startDate &&
                                            ` - ${formatDateOnly(new Date(leave.endDate))}`}
                                    </div>
                                </div>
                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                                    Approved
                                </span>
                            </div>
                        ))}
                        {upcomingLeaves.length > 5 && (
                            <Link
                                href="/dashboard/leave-manager"
                                className="text-primary mt-2 text-center text-sm hover:underline"
                            >
                                View all {upcomingLeaves.length} leaves
                            </Link>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
