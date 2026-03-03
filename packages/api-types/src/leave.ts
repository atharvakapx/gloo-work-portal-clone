import type {
    ApiPaginationMetadata,
    ApiResponseSuccess,
} from "@gloo-work-portal/types/api";
import type {
    HalfDayPeriodValue,
    LeaveApplicationStatusValue,
    LeaveBalanceAdjustmentTypeValue,
    LeaveTypeValue,
} from "@gloo-work-portal/types/db";

export type LeaveDocument = {
    id: string;
    upload: {
        id: string;
        key: string;
        isPublic: boolean;
        url: string;
    };
};

export type LeaveApplication = {
    id: string;
    user: {
        id: string;
        name: string | null;
    };
    appliedBy: {
        id: string;
        name: string | null;
    };
    leaveType: LeaveTypeValue;
    status: LeaveApplicationStatusValue;
    startDate: string;
    endDate: string;
    startTime: string | null;
    endTime: string | null;
    isHalfDay: boolean;
    halfDayPeriod: HalfDayPeriodValue | null;
    reason: string | null;
    othersDescription: string | null;
    totalDays: string;
    totalHours: string | null;
    approvedBy: {
        id: string;
        name: string | null;
    } | null;
    approvedAt: string | null;
    declinedBy: {
        id: string;
        name: string | null;
    } | null;
    declinedAt: string | null;
    declineReason: string | null;
    cancelledBy: {
        id: string;
        name: string | null;
    } | null;
    cancelledAt: string | null;
    documents: LeaveDocument[];
    year: number;
    createdAt: string;
};

export type LeaveBalanceAdjustment = {
    id: string;
    adjustmentType: LeaveBalanceAdjustmentTypeValue;
    days: string;
    leaveType: LeaveTypeValue;
    reason: string;
    adjustedBy: {
        id: string;
        name: string | null;
    };
    createdAt: string;
};

export type LeaveBalance = {
    id: string;
    userId: string;
    year: number;
    annualQuota: string;
    medicalQuota: string;
    childcareQuota: string;
    compassionateQuota: string;
    annualUsed: string;
    annualPending: string;
    annualAvailable: string;
    medicalUsed: string;
    medicalPending: string;
    medicalAvailable: string;
    childcareUsed: string;
    childcarePending: string;
    childcareAvailable: string;
    compassionateUsed: string;
    compassionatePending: string;
    compassionateAvailable: string;
    offInLieuQuota: string;
    offInLieuUsed: string;
    offInLieuPending: string;
    offInLieuAvailable: string;
    adjustments: LeaveBalanceAdjustment[];
};

export type PublicHoliday = {
    id: string;
    name: string;
    date: string;
    country: string;
    year: number;
    createdBy: {
        id: string;
        name: string | null;
    };
};

export type BlockOutDate = {
    id: string;
    startDate: string;
    endDate: string;
    reason: string;
    appliesToAll: boolean;
    createdBy: {
        id: string;
        name: string | null;
    };
};

export type OffInLieu = {
    id: string;
    userId: string;
    grantedBy: {
        id: string;
        name: string | null;
    };
    date: string;
    hours: string;
    reason: string;
    isUsed: boolean;
    usedInLeaveApplicationId: string | null;
    year: number;
};

export type LeaveSettings = {
    id: string;
    maxConcurrentLeaves: number;
    updatedBy: {
        id: string;
        name: string | null;
    };
};

export type UserBirthday = {
    id: string;
    name: string | null;
    birthday: string;
};

export type TeamLeaveCalendar = {
    leaves: LeaveApplication[];
    holidays: PublicHoliday[];
    birthdays: UserBirthday[];
    blockOutDates: BlockOutDate[];
};

export type GetLeaveApplicationsApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        applications: LeaveApplication[];
    }
>;

export type GetLeaveApplicationByIdApiResponse =
    ApiResponseSuccess<LeaveApplication>;

export type CreateLeaveApplicationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateLeaveApplicationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type ApproveLeaveApplicationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeclineLeaveApplicationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type CancelLeaveApplicationApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetLeaveBalanceApiResponse = ApiResponseSuccess<LeaveBalance>;

export type GetPublicHolidaysApiResponse = ApiResponseSuccess<{
    holidays: PublicHoliday[];
}>;

export type CreatePublicHolidayApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdatePublicHolidayApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeletePublicHolidayApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetBlockOutDatesApiResponse = ApiResponseSuccess<{
    blockOutDates: BlockOutDate[];
}>;

export type CreateBlockOutDateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type UpdateBlockOutDateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type DeleteBlockOutDateApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetTeamLeaveCalendarApiResponse =
    ApiResponseSuccess<TeamLeaveCalendar>;

export type AddOffInLieuApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetOffInLieuApiResponse = ApiResponseSuccess<{
    offInLieu: OffInLieu[];
}>;

export type AdjustLeaveBalanceApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type GetLeaveSettingsApiResponse = ApiResponseSuccess<LeaveSettings>;

export type UpdateLeaveSettingsApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type SetLeaveQuotaApiResponse = ApiResponseSuccess<{
    id: string;
}>;

export type CompanyLeaveSummary = {
    totalUsedDays: string;
    totalPendingDays: string;
    totalUnusedDays: string;
    totalQuotaDays: string;
    teamLeaveBalance: string;
};

export type GetCompanyLeaveSummaryApiResponse =
    ApiResponseSuccess<CompanyLeaveSummary>;

export type UserLeaveBreakdown = {
    userId: string;
    userName: string | null;
    annualBooked: string;
    annualBalance: string;
    medicalUsed: string;
    othersUsed: string;
    timeOffHoursUsed: string;
};

export type GetUserLeaveBreakdownApiResponse = ApiResponseSuccess<
    ApiPaginationMetadata & {
        users: UserLeaveBreakdown[];
    }
>;
