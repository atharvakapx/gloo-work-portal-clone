import {
    DB_ID_PREFIXES,
    LEAD_CLASSIFICATION,
    PROJECT_TYPE,
    QUOTATION_PRICING_TYPES,
    QUOTATION_STATUS,
    TASK_STATUS,
    TIME_ENTRY_STATUS,
    TIME_ENTRY_TYPES,
    TIME_RECURRENCE_FREQUENCIES,
    LEAVE_TYPES,
    LEAVE_APPLICATION_STATUS,
    HALF_DAY_PERIODS,
    LEAVE_BALANCE_ADJUSTMENT_TYPES,
    type APPS,
    type APP_ACCESS_TYPES,
    type BILLING_STATUS,
    type CAMPAIGN_LOG_TYPES,
    type CAMPAIGN_STATUS,
    type CLIENT_TYPES,
    type COST_TYPES,
    type EXPENSE_TYPES,
    type INVOICE_STATUS,
    type LEAD_STATUS,
    type LEAD_TYPE,
    type NOTIFICATION_CHANNELS,
    type NOTIFICATION_TYPES,
    type PASSWORD_ACCESS_TYPES,
    type PASSWORD_CATEGORIES,
    type POOF_PROFIT_TYPES,
    type PROJECT_ACCESS_TYPES,
    type PROJECT_STATUS,
    type RENEWAL_TYPES,
    type TIME_ENTRY_CATEGORIES,
    type UPLOAD_STATUSES,
    type UPLOAD_TYPES,
    type USER_TYPES,
} from "@gloo-work-portal/constants/db";

export type DbIdPrefix = keyof typeof DB_ID_PREFIXES;

export type ExpenseType = keyof typeof EXPENSE_TYPES;
export type ExpenseTypeValue = (typeof EXPENSE_TYPES)[ExpenseType];

export type UploadType = keyof typeof UPLOAD_TYPES;
export type UploadTypeValue = (typeof UPLOAD_TYPES)[UploadType];

export type UploadStatus = keyof typeof UPLOAD_STATUSES;
export type UploadStatusValue = (typeof UPLOAD_STATUSES)[UploadStatus];

export type PasswordCategory = keyof typeof PASSWORD_CATEGORIES;
export type PasswordCategoryValue =
    (typeof PASSWORD_CATEGORIES)[PasswordCategory];

export type App = keyof typeof APPS;
export type AppValue = (typeof APPS)[App];

export type AppAccessType = keyof typeof APP_ACCESS_TYPES;
export type AppAccessTypeValue = (typeof APP_ACCESS_TYPES)[AppAccessType];

export type ProjectAccessType = keyof typeof PROJECT_ACCESS_TYPES;
export type ProjectAccessTypeValue =
    (typeof PROJECT_ACCESS_TYPES)[ProjectAccessType];

export type ProjectStatus = keyof typeof PROJECT_STATUS;
export type ProjectStatusValue = (typeof PROJECT_STATUS)[ProjectStatus];

export type ProjectType = keyof typeof PROJECT_TYPE;
export type ProjectTypeValue = (typeof PROJECT_TYPE)[ProjectType];

export type TaskStatus = keyof typeof TASK_STATUS;
export type TaskStatusValue = (typeof TASK_STATUS)[TaskStatus];

export type LeadStatus = keyof typeof LEAD_STATUS;
export type LeadStatusValue = (typeof LEAD_STATUS)[LeadStatus];

export type LeadType = keyof typeof LEAD_TYPE;
export type LeadTypeValue = (typeof LEAD_TYPE)[LeadType];

export type LeadClassification = keyof typeof LEAD_CLASSIFICATION;
export type LeadClassificationValue =
    (typeof LEAD_CLASSIFICATION)[LeadClassification];

export type CostType = keyof typeof COST_TYPES;
export type CostTypeValue = (typeof COST_TYPES)[CostType];

export type RenewalType = keyof typeof RENEWAL_TYPES;
export type RenewalTypeValue = (typeof RENEWAL_TYPES)[RenewalType];

export type BillingStatus = keyof typeof BILLING_STATUS;
export type BillingStatusValue = (typeof BILLING_STATUS)[BillingStatus];

export type InvoiceStatus = keyof typeof INVOICE_STATUS;
export type InvoiceStatusValue = (typeof INVOICE_STATUS)[InvoiceStatus];

export type PoofProfitType = keyof typeof POOF_PROFIT_TYPES;
export type PoofProfitTypeValue = (typeof POOF_PROFIT_TYPES)[PoofProfitType];

export type CampaignStatus = keyof typeof CAMPAIGN_STATUS;
export type CampaignStatusValue = (typeof CAMPAIGN_STATUS)[CampaignStatus];

export type TimeEntryCategory = keyof typeof TIME_ENTRY_CATEGORIES;
export type TimeEntryCategoryValue =
    (typeof TIME_ENTRY_CATEGORIES)[TimeEntryCategory];

export type TimeEntryType = keyof typeof TIME_ENTRY_TYPES;
export type TimeEntryTypeValue = (typeof TIME_ENTRY_TYPES)[TimeEntryType];

export type TimeRecurrenceFrequency = keyof typeof TIME_RECURRENCE_FREQUENCIES;
export type TimeRecurrenceFrequencyValue =
    (typeof TIME_RECURRENCE_FREQUENCIES)[TimeRecurrenceFrequency];

export type TimeEntryStatus = keyof typeof TIME_ENTRY_STATUS;
export type TimeEntryStatusValue = (typeof TIME_ENTRY_STATUS)[TimeEntryStatus];

export type PasswordAccessType = keyof typeof PASSWORD_ACCESS_TYPES;
export type PasswordAccessTypeValue =
    (typeof PASSWORD_ACCESS_TYPES)[PasswordAccessType];

export type ClientType = keyof typeof CLIENT_TYPES;
export type ClientTypeValue = (typeof CLIENT_TYPES)[ClientType];

export type CampaignLogType = keyof typeof CAMPAIGN_LOG_TYPES;
export type CampaignLogTypeValue = (typeof CAMPAIGN_LOG_TYPES)[CampaignLogType];

export type UserType = keyof typeof USER_TYPES;
export type UserTypeValue = (typeof USER_TYPES)[UserType];

export type NotificationChannel = keyof typeof NOTIFICATION_CHANNELS;
export type NotificationChannelValue =
    (typeof NOTIFICATION_CHANNELS)[NotificationChannel];

export type NotificationType = keyof typeof NOTIFICATION_TYPES;
export type NotificationTypeValue = {
    [K in keyof typeof NOTIFICATION_TYPES]: (typeof NOTIFICATION_TYPES)[K][keyof (typeof NOTIFICATION_TYPES)[K]];
}[keyof typeof NOTIFICATION_TYPES];

export type QuotationPricingType = keyof typeof QUOTATION_PRICING_TYPES;
export type QuotationPricingTypeValue =
    (typeof QUOTATION_PRICING_TYPES)[QuotationPricingType];

export type QuotationStatus = keyof typeof QUOTATION_STATUS;
export type QuotationStatusValue = (typeof QUOTATION_STATUS)[QuotationStatus];

export type LeaveType = keyof typeof LEAVE_TYPES;
export type LeaveTypeValue = (typeof LEAVE_TYPES)[LeaveType];

export type LeaveApplicationStatus = keyof typeof LEAVE_APPLICATION_STATUS;
export type LeaveApplicationStatusValue =
    (typeof LEAVE_APPLICATION_STATUS)[LeaveApplicationStatus];

export type HalfDayPeriod = keyof typeof HALF_DAY_PERIODS;
export type HalfDayPeriodValue = (typeof HALF_DAY_PERIODS)[HalfDayPeriod];

export type LeaveBalanceAdjustmentType =
    keyof typeof LEAVE_BALANCE_ADJUSTMENT_TYPES;
export type LeaveBalanceAdjustmentTypeValue =
    (typeof LEAVE_BALANCE_ADJUSTMENT_TYPES)[LeaveBalanceAdjustmentType];
