import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type DashboardSummary = {
    weeklyHours: { logged: number; expected: number };
    taskCounts: {
        inProgress: number;
        forReview: number;
        blocked: number;
        dueThisWeek: number;
    };
    expenseSummary: {
        pendingCount: number;
        pendingAmount: number;
        unpaidCount: number;
        unpaidAmount: number;
    };
    notificationUnreadCount: number;
};

export type AdminDashboardSummary = {
    cashflow: {
        currentMonthNet: number;
        trend: "up" | "down" | "neutral";
    };
    leadPipeline: {
        activeCount: number;
        totalValue: number;
        avgCloseRate: number;
    };
    teamAvailability: {
        onLeaveToday: number;
        onLeaveThisWeek: number;
        totalTeamSize: number;
    };
    campaigns: { activeCount: number; totalPoofValue: number };
};

export type GetDashboardSummaryApiResponse =
    ApiResponseSuccess<DashboardSummary>;

export type GetAdminDashboardSummaryApiResponse =
    ApiResponseSuccess<AdminDashboardSummary>;
