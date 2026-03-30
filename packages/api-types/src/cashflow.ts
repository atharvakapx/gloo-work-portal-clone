import type { ApiResponseSuccess } from "@gloo-work-portal/types/api";

export type CashflowMonth = {
    month: string;
    revenue: number;
    totalCosts: number;
    netCashflow: number;
    paidInvoices: number;
    unpaidInvoices: number;
};

export type CashflowPeriodSummary = {
    next1Month: number;
    next3Months: number;
    next6Months: number;
    next12Months: number;
};

// Detailed current month breakdown
export type CashflowCurrentMonthDetails = {
    month: string;
    revenue: number; // Total revenue (campaignRevenue + projectRevenue)
    campaignRevenue: number; // billedAmount divided across campaign months
    projectRevenue: number; // From paid project invoices by invoiceDate (total)
    projectTypeRevenue: number; // Revenue from "project" type projects
    retainerRevenue: number; // Revenue from "retainer" type projects
    expenses: number; // All expenses by paymentDate
    costs: number; // Monthly costs + annual costs in renewal month
    proofTrackerCosts: number; // (billedAmount - poofProfitAmount) divided across months
    totalCosts: number; // expenses + costs + proofTrackerCosts
    netCashflow: number;
    paidInvoices: number; // Paid project invoices for this month
    unpaidInvoices: number; // Unpaid project invoices for this month
};

export type CashflowOverview = {
    currentMonth: CashflowCurrentMonthDetails;
    monthlyTrend: CashflowMonth[]; // next 12 months flow
    summary: CashflowPeriodSummary; // quick numbers (1,3,6,12)
};

export type GetCashflowOverviewResponse = ApiResponseSuccess<CashflowOverview>;

export type GetCashflowMonthDetailsResponse =
    ApiResponseSuccess<CashflowCurrentMonthDetails>;
