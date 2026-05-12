"use client";

import { AnnouncementsBanner } from "@/components/dashboard/announcements-banner";
import { CompanyPulse } from "@/components/dashboard/company-pulse";
import { DashboardGreeting } from "@/components/dashboard/dashboard-greeting";
import { MyExpenses } from "@/components/dashboard/my-expenses";
import { MyTaskbar } from "@/components/dashboard/my-taskbar";
import { PendingResponseRequests } from "@/components/dashboard/pending-response-requests";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentNotifications } from "@/components/dashboard/recent-notifications";
import { TeamCapacity } from "@/components/dashboard/team-capacity";
import { TodaysTasks } from "@/components/dashboard/todays-tasks";
import { UpcomingDeadlines } from "@/components/dashboard/upcoming-deadlines";
import { UpcomingLeave } from "@/components/dashboard/upcoming-leave";
import { WeeklyHoursSummary } from "@/components/dashboard/weekly-hours-summary";
import { useDashboardSummary } from "@/hooks/dashboard/useDashboardSummary";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
    const { data: session, isPending } = useSession();
    const userId = session?.user?.id ?? "";
    const { data: user, isLoading: isUserLoading } = useUser(userId, !!userId);

    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;

    const hasDashboardAccess = hasAppAccess({
        user,
        app: APPS.DASHBOARD,
    });

    const hasDashboardAdminAccess = hasAppAccess({
        user,
        app: APPS.DASHBOARD,
        requiredAccessType: APP_ACCESS_TYPES.ADMIN,
    });

    const canViewDashboard = isAdmin || hasDashboardAccess;

    const { data: dashboardData, isLoading: isDashboardLoading } =
        useDashboardSummary(canViewDashboard ? userId : "");

    if (isPending || isUserLoading) {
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

    return (
        <div className="flex flex-col gap-6 p-6">
            <AnnouncementsBanner />
            {!canViewDashboard ? (
                <>
                    <DashboardGreeting
                        userId={userId}
                        userName={userName}
                        showSummary={false}
                    />
                    <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
                        <h2 className="text-2xl font-semibold">
                            Welcome to the Portal
                        </h2>
                        <p className="text-muted-foreground text-base">
                            Use the sidebar to navigate to your apps and get
                            started.
                        </p>
                    </div>
                </>
            ) : (
                <>
                    <div className="flex flex-col gap-4">
                        <DashboardGreeting
                            userId={userId}
                            userName={userName}
                        />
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

                    <MyTaskbar
                        data={dashboardData}
                        isLoading={isDashboardLoading}
                    />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <WeeklyHoursSummary
                            data={dashboardData}
                            isLoading={isDashboardLoading}
                        />
                        <UpcomingLeave
                            userId={userId}
                            teamAvailability={dashboardData?.teamAvailability}
                        />
                        <UpcomingDeadlines userId={userId} />
                    </div>

                    <MyExpenses userId={userId} />

                    {(isAdmin || hasDashboardAdminAccess) && <CompanyPulse />}
                    <TeamCapacity
                        showIndividual={isAdmin || hasDashboardAdminAccess}
                    />
                </>
            )}
        </div>
    );
}
