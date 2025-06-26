import {
    DB_ID_PREFIXES,
    type APP_ACCESS_TYPES,
    type APPS,
    type EXPENSE_TYPES,
    type LEAD_PRIORITY,
    type LEAD_STATUS,
    type LEAD_TYPE,
    type PASSWORD_CATEGORIES,
    type PROJECT_ACCESS_TYPES,
    type PROJECT_STATUS,
    type UPLOAD_TYPES,
} from "@gloo-work-portal/constants/db";

export type DbIdPrefix = keyof typeof DB_ID_PREFIXES;

export type ExpenseType = keyof typeof EXPENSE_TYPES;
export type ExpenseTypeValue = (typeof EXPENSE_TYPES)[ExpenseType];

export type UploadType = keyof typeof UPLOAD_TYPES;
export type UploadTypeValue = (typeof UPLOAD_TYPES)[UploadType];

export type PasswordCategory = keyof typeof PASSWORD_CATEGORIES;
export type PasswordCategoryValue = (typeof PASSWORD_CATEGORIES)[PasswordCategory];

export type App = keyof typeof APPS;
export type AppValue = (typeof APPS)[App];

export type AppAccessType = keyof typeof APP_ACCESS_TYPES;
export type AppAccessTypeValue = (typeof APP_ACCESS_TYPES)[AppAccessType];

export type ProjectAccessType = keyof typeof PROJECT_ACCESS_TYPES;
export type ProjectAccessTypeValue = (typeof PROJECT_ACCESS_TYPES)[ProjectAccessType];

export type ProjectStatus = keyof typeof PROJECT_STATUS;
export type ProjectStatusValue = (typeof PROJECT_STATUS)[ProjectStatus];

export type LeadStatus = keyof typeof LEAD_STATUS;
export type LeadStatusValue = (typeof LEAD_STATUS)[LeadStatus];

export type LeadPriority = keyof typeof LEAD_PRIORITY;
export type LeadPriorityValue = (typeof LEAD_PRIORITY)[LeadPriority];

export type LeadType = keyof typeof LEAD_TYPE;
export type LeadTypeValue = (typeof LEAD_TYPE)[LeadType];
