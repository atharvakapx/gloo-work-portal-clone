"use client";

import { CompanyPulse } from "@/components/dashboard/company-pulse";
import { TeamCapacity } from "@/components/dashboard/team-capacity";
import { DashboardGreeting } from "@/components/dashboard/dashboard-greeting";
import { MyExpenses } from "@/components/dashboard/my-expenses";
import { MyTasksOverview } from "@/components/dashboard/my-tasks-overview";
import { PendingResponseRequests } from "@/components/dashboard/pending-response-requests";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentNotifications } from "@/components/dashboard/recent-notifications";
import { TodaysTasks } from "@/components/dashboard/todays-tasks";
import { UpcomingDeadlines } from "@/components/dashboard/upcoming-deadlines";
import { UpcomingLeave } from "@/components/dashboard/upcoming-leave";
import { WeeklyHoursSummary } from "@/components/dashboard/weekly-hours-summary";
import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import { useSession } from "@/lib/auth";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
    const { data: session, isPending } = useSession();
    const userId = session?.user?.id ?? "";
    const { data: dashboardData, isLoading: isDashboardLoading } =
        useDashboardSummary(userId);

    if (isPending) {
        return (
            <div className="flex h-[calc(100dvh-90px)] items-center justify-center">
                <Loader2 className="text-muted-foreground size-8 animate-spin" />
            </div>
        );
    }

    if (!session?.user) {
        return null;
    }

    const userName = session.user.name;
    const isAdmin = session.user.type === USER_TYPES.ADMIN;

    return (
        <div className="flex flex-col gap-6 p-6">
            <div className="flex flex-col gap-4">
                <DashboardGreeting userId={userId} userName={userName} />
                <QuickActions />
            </div>

            <section className="flex flex-col gap-3">
                <h2 className="text-muted-foreground text-sm font-medium uppercase tracking-wide">
                    Today
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <TodaysTasks userId={userId} />
                    <PendingResponseRequests userId={userId} />
                    <RecentNotifications userId={userId} />
                </div>
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-muted-foreground text-sm font-medium uppercase tracking-wide">
                    This Week
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <WeeklyHoursSummary
                        data={dashboardData}
                        isLoading={isDashboardLoading}
                    />
                    <MyTasksOverview userId={userId} />
                    <UpcomingDeadlines userId={userId} />
                </div>
            </section>

            <section className="flex flex-col gap-3">
                <h2 className="text-muted-foreground text-sm font-medium uppercase tracking-wide">
                    My Summary
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
                    <UpcomingLeave
                        userId={userId}
                        teamAvailability={dashboardData?.teamAvailability}
                    />
                    <MyExpenses userId={userId} />
                </div>
            </section>

            {isAdmin && <CompanyPulse />}
            {isAdmin && <TeamCapacity />}
        </div>
    );
}
