import {
    HALF_DAY_PERIODS,
    LEAVE_BALANCE_ADJUSTMENT_TYPES,
    LEAVE_TYPES,
    LEAVE_TYPES_REQUIRING_DOCUMENT,
} from "@gloo-work-portal/constants/db";
import { z } from "zod";

const leaveTypeValues = [
    LEAVE_TYPES.ANNUAL,
    LEAVE_TYPES.NO_PAY,
    LEAVE_TYPES.MEDICAL,
    LEAVE_TYPES.COMPASSIONATE,
    LEAVE_TYPES.NATIONAL_SERVICE,
    LEAVE_TYPES.CHILDCARE,
    LEAVE_TYPES.TIME_OFF,
    LEAVE_TYPES.OTHERS,
] as const;

const halfDayPeriodValues = [
    HALF_DAY_PERIODS.MORNING,
    HALF_DAY_PERIODS.AFTERNOON,
] as const;

const adjustmentTypeValues = [
    LEAVE_BALANCE_ADJUSTMENT_TYPES.ADD,
    LEAVE_BALANCE_ADJUSTMENT_TYPES.DEDUCT,
] as const;

export const createLeaveApplicationSchema = z
    .object({
        userId: z.string().min(1, "User ID is required"),
        leaveType: z.enum(leaveTypeValues),
        startDate: z.string().min(1, "Start date is required"),
        endDate: z.string().min(1, "End date is required"),
        startTime: z.string().optional(),
        endTime: z.string().optional(),
        isHalfDay: z.boolean(),
        halfDayPeriod: z.enum(halfDayPeriodValues).optional(),
        reason: z.string().optional(),
        othersDescription: z.string().optional(),
        documentIds: z.array(z.string()).optional(),
    })
    .check((ctx) => {
        const leaveTypesRequiringDoc =
            LEAVE_TYPES_REQUIRING_DOCUMENT as readonly string[];
        if (leaveTypesRequiringDoc.includes(ctx.value.leaveType)) {
            if (!ctx.value.documentIds || ctx.value.documentIds.length === 0) {
                ctx.issues.push({
                    code: "custom",
                    message: "Document is required for this leave type",
                    path: ["documentIds"],
                    input: ctx.value,
                });
            }
        }

        if (ctx.value.leaveType === "others" && !ctx.value.othersDescription) {
            ctx.issues.push({
                code: "custom",
                message: "Description is required for 'Others' leave type",
                path: ["othersDescription"],
                input: ctx.value,
            });
        }

        if (ctx.value.leaveType === "time_off") {
            if (!ctx.value.startTime || !ctx.value.endTime) {
                ctx.issues.push({
                    code: "custom",
                    message: "Start and end time are required for Time Off",
                    path: ["startTime"],
                    input: ctx.value,
                });
            }
        }

        if (ctx.value.isHalfDay && !ctx.value.halfDayPeriod) {
            ctx.issues.push({
                code: "custom",
                message:
                    "Half day period is required when applying for half day",
                path: ["halfDayPeriod"],
                input: ctx.value,
            });
        }

        // Validate endDate >= startDate
        if (new Date(ctx.value.endDate) < new Date(ctx.value.startDate)) {
            ctx.issues.push({
                code: "custom",
                message: "End date must be on or after start date",
                path: ["endDate"],
                input: ctx.value,
            });
        }
    });

export type CreateLeaveApplicationSchema = z.infer<
    typeof createLeaveApplicationSchema
>;

export const updateLeaveApplicationSchema = z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    isHalfDay: z.boolean().optional(),
    halfDayPeriod: z.enum(halfDayPeriodValues).optional(),
    reason: z.string().optional(),
    othersDescription: z.string().optional(),
    documentIds: z.array(z.string()).optional(),
});

export type UpdateLeaveApplicationSchema = z.infer<
    typeof updateLeaveApplicationSchema
>;

export const approveLeaveApplicationSchema = z.object({});

export type ApproveLeaveApplicationSchema = z.infer<
    typeof approveLeaveApplicationSchema
>;

export const declineLeaveApplicationSchema = z.object({
    reason: z.string().min(1, "Decline reason is required"),
});

export type DeclineLeaveApplicationSchema = z.infer<
    typeof declineLeaveApplicationSchema
>;

export const createPublicHolidaySchema = z.object({
    name: z.string().min(1, "Name is required"),
    date: z.string().min(1, "Date is required"),
    country: z.string().min(1, "Country is required"),
});

export type CreatePublicHolidaySchema = z.infer<
    typeof createPublicHolidaySchema
>;

export const updatePublicHolidaySchema = z.object({
    name: z.string().optional(),
    date: z.string().optional(),
    country: z.string().optional(),
});

export type UpdatePublicHolidaySchema = z.infer<
    typeof updatePublicHolidaySchema
>;

export const createBlockOutDateSchema = z
    .object({
        startDate: z.string().min(1, "Start date is required"),
        endDate: z.string().min(1, "End date is required"),
        reason: z.string().min(1, "Reason is required"),
        appliesToAll: z.boolean().optional().default(true),
    })
    .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
        message: "End date must be on or after start date",
        path: ["endDate"],
    });

export type CreateBlockOutDateSchema = z.infer<typeof createBlockOutDateSchema>;

export const updateBlockOutDateSchema = z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    reason: z.string().optional(),
    appliesToAll: z.boolean().optional(),
});

export type UpdateBlockOutDateSchema = z.infer<typeof updateBlockOutDateSchema>;

export const addOffInLieuSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    date: z.string().min(1, "Date is required"),
    hours: z.number().min(0.5, "Minimum 0.5 hours"),
    reason: z.string().min(1, "Reason is required"),
});

export type AddOffInLieuSchema = z.infer<typeof addOffInLieuSchema>;

export const adjustLeaveBalanceSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    leaveType: z.enum(leaveTypeValues),
    adjustmentType: z.enum(adjustmentTypeValues),
    days: z.number().min(0.5, "Minimum 0.5 days"),
    reason: z.string().min(1, "Reason is required"),
});

export type AdjustLeaveBalanceSchema = z.infer<typeof adjustLeaveBalanceSchema>;

export const setConcurrentLeaveLimitSchema = z.object({
    maxConcurrentLeaves: z.number().min(1, "Minimum 1"),
});

export type SetConcurrentLeaveLimitSchema = z.infer<
    typeof setConcurrentLeaveLimitSchema
>;

export const setAnnualLeaveQuotaSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    annualQuota: z.number().min(0, "Minimum 0"),
    medicalQuota: z.number().min(0, "Minimum 0").optional(),
    childcareQuota: z.number().min(0, "Minimum 0").optional(),
    compassionateQuota: z.number().min(0, "Minimum 0").optional(),
    offInLieuQuota: z.number().min(0, "Minimum 0").optional(),
    year: z.number().optional(),
});

export type SetAnnualLeaveQuotaSchema = z.infer<
    typeof setAnnualLeaveQuotaSchema
>;
