import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type CashflowMonth = {
    month: string;
    revenue: number;
    totalCosts: number;
    netCashflow: number;
};

export type CashflowPeriodSummary = {
    last1Month: number;
    last3Months: number;
    last6Months: number;
    last12Months: number;
};

// Detailed current month breakdown
export type CashflowCurrentMonthDetails = {
    month: string;
    revenue: number;
    expenses: number; // From expense table
    costs: number; // From cost table (monthly converted)
    campaignSpend: number; // From campaigns spentAmount
    totalCosts: number; // expenses + costs + campaignSpend
    netCashflow: number;
};

export type CashflowOverview = {
    currentMonth: CashflowCurrentMonthDetails;
    monthlyTrend: CashflowMonth[]; // last 12 months flow
    summary: CashflowPeriodSummary; // quick numbers (1,3,6,12)
};

export type GetCashflowOverviewResponse = ApiResponseSuccess<CashflowOverview>;

export type GetCashflowMonthDetailsResponse =
    ApiResponseSuccess<CashflowCurrentMonthDetails>;
