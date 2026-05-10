import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type HoursBreakdown = {
    logged: number;
    expected: number;
    billable: number;
    nonBillable: number;
};

export type DashboardSummary = {
    weeklyHours: HoursBreakdown;
    monthlyHours: HoursBreakdown;
    taskCounts: {
        new: number;
        inProgress: number;
        forReview: number;
        forRevision: number;
        onHold: number;
        delayed: number;
        dueThisWeek: number;
    };
    expenseSummary: {
        pendingCount: number;
        pendingAmount: number;
        unpaidCount: number;
        unpaidAmount: number;
        recentExpenses: Array<{
            id: string;
            description: string | null;
            totalAmount: string;
            type: string;
        }>;
    };
    notificationUnreadCount: number;
    teamAvailability?: {
        onLeaveToday: number;
        onLeaveThisWeek: number;
        totalTeamSize: number;
    };
};

export type AdminDashboardSummary = {
    annualRevenue: {
        currentYearTotal: number;
        trend: "up" | "down" | "neutral";
    };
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

export type CapacityEntry = {
    userId: string;
    userName: string;
    departmentId: string | null;
    departmentName: string | null;
    totalHours: number;
    billableHours: number;
    nonBillableHours: number;
    availableHours: number;
};

export type DepartmentCapacity = {
    departmentId: string;
    departmentName: string;
    totalHours: number;
    billableHours: number;
    nonBillableHours: number;
    unassignedHours: number;
    availableHours: number;
    memberCount: number;
    members: CapacityEntry[];
};

export type TeamCapacityResponse = {
    departments: DepartmentCapacity[];
    unassigned: CapacityEntry[];
};

export type GetTeamCapacityApiResponse =
    ApiResponseSuccess<TeamCapacityResponse>;
