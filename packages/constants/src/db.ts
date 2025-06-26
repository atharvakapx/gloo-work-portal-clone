export const BASE_DB_ID_LENGTH = 26;

export const DB_ID_PREFIXES = {
    USER: "usr",
    SESSION: "ses",
    ACCOUNT: "act",
    VERIFICATION: "ver",
    EXPENSE: "exp",
    UPLOAD: "upl",
    PROJECT: "prj",
    PASSWORD: "pwd",
    CLIENT: "clt",
    PROJECT_SUBMISSION: "psn",
    LEAD: "led",
    COST: "cst",
    CAMPAIGN: "cmp",
} as const;

export const EXPENSE_TYPES = {
    STAFF: "staff",
    PROJECT: "project",
    MISC: "misc",
} as const;

export const UPLOAD_TYPES = {
    EXPENSE: "expense",
} as const;

export const PASSWORD_CATEGORIES = {
    GENERAL: "general",
    PRODUCTION: "production",
    ACCOUNTS: "accounts",
    GROWTH: "growth",
    SOCIAL: "social",
    CLIENTS: "clients",
    OTHER: "other",
} as const;

export const APP_ACCESS_TYPES = {
    USER: "user",
    ADMIN: "admin",
} as const;

export const PROJECT_ACCESS_TYPES = {
    VIEWER: "viewer",
    EDITOR: "editor",
    OWNER: "owner",
} as const;

export const APPS = {
    TIME_MANAGER: "time_manager",
    PROJECT_MANAGER: "project_manager",
    SALES_MANAGER: "sales_manager",
    CASHFLOW_MANAGER: "cashflow_manager",
    PASSWORD_MANAGER: "password_manager",
    SUBMIT_EXPENSE_FORM: "submit_expense_form",
    QUOTATION_GENERATOR: "quotation_generator",
    COST_CALCULATOR: "cost_calculator",
    POOF_TRACKER: "poof_tracker",
    LEAVE_MANAGER: "leave_manager",
    ANON_FEEDBACK_FORM: "anon_feedback_form",
    WELLNESS_CHECK: "wellness_check",
    HOUSE_RULES: "house_rules",
    ONBOARDING: "onboarding",
    TEAM_DIRECTORY: "team_directory",
} as const;

export const PROJECT_STATUS = {
    ACTIVE: "active",
    COMPLETED: "completed",
} as const;

export const LEAD_STATUS = {
    NEW: "new",
    QUALIFIED: "qualified",
    IN_PROGRESS: "in_progress",
    WITH_CLIENT: "with_client",
    WON: "won",
    LOST: "lost",
    GHOSTED: "ghosted",
} as const;

export const LEAD_PRIORITY = {
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high",
} as const;

export const LEAD_TYPE = {
    QUOTATION: "quotation",
    PITCH: "pitch",
} as const;

export const COST_TYPES = {
    FIXED: "fixed",
    TECH: "tech",
} as const;

export const RENEWAL_TYPES = {
    ANNUAL: "annual",
    MONTHLY: "monthly",
    QUARTERLY: "quarterly",
    ONE_OFF: "one_off",
} as const;

export const BILLING_STATUS = {
    UNBILLED: "unbilled",
    INVOICED: "invoiced",
    PAID: "paid",
} as const;

export const POOF_PROFIT_TYPES = {
    FIXED: "fixed",
    PERCENTAGE: "percentage",
} as const;

export const CAMPAIGN_STATUS = {
    PENDING: "pending",
    ACTIVE: "active",
    ON_HOLD: "on_hold",
    ENDED: "ended",
} as const;
