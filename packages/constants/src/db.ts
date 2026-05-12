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
    TIME_ENTRY: "tme",
    GOOGLE_CALENDAR_SYNC: "gcs",
    RECURRENCE_PATTERN: "rcp",
    EXPENSE_ITEM: "etm",
    LEAD_LOG: "llg",
    CAMPAIGN_LOG: "clg",
    NOTIFICATION: "ntf",
    NOTIFICATION_RECIPIENT: "ntr",
    DEPARTMENT: "dpt",
    QUOTATION: "qtn",
    SERVICE: "srv",
    SERVICE_CATEGORY: "scg",
    PROJECT_TASK: "ptk",
    TASK_LOG: "tlg",
    TASK_NOTE: "tnt",
    TASK_SUBMISSION: "tsb",
    TASK_TEMPLATE: "ttl",
    TASK_TEMPLATE_CATEGORY: "ttc",
    TASK_TEMPLATE_SUBTASK: "tts",
    LEAVE_APPLICATION: "lva",
    LEAVE_BALANCE: "lvb",
    LEAVE_BALANCE_ADJUSTMENT: "lba",
    PUBLIC_HOLIDAY: "phd",
    BLOCK_OUT_DATE: "bod",
    OFF_IN_LIEU: "oil",
    LEAVE_DOCUMENT: "ldc",
    LEAVE_SETTINGS: "lsg",
    PROJECT_INVOICE: "piv",
    TEAM_RULE_SECTION: "trs",
    ANNOUNCEMENT: "ann",
} as const;

export const EXPENSE_TYPES = {
    STAFF: "staff",
    PROJECT: "project",
    MISC: "misc",
} as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[keyof typeof EXPENSE_TYPES];

export const UPLOAD_TYPES = {
    EXPENSE_FILE: "expense-file",
    USER_PROFILE: "user-profile",
    PROJECT_SUBMISSION_FILE: "project-submission-file",
    LEAD_COST_FILE: "lead-cost-file",
    CAMPAIGN_FILE: "campaign-file",
    LEAVE_DOCUMENT: "leave-document",
    PROJECT_INVOICE_FILE: "project-invoice-file",
    EDITOR_IMAGE: "editor-image",
} as const;

export type UploadType = (typeof UPLOAD_TYPES)[keyof typeof UPLOAD_TYPES];

export const PASSWORD_CATEGORIES = {
    GENERAL: "general",
    PRODUCTION: "production",
    ACCOUNTS: "accounts",
    GROWTH: "growth",
    SOCIAL: "social",
    CLIENTS: "clients",
    OTHER: "other",
} as const;

export const AUTHENTICATION_METHODS = {
    NONE: "none",
    GOOGLE: "google",
    SMS: "sms",
} as const;

export const APP_ACCESS_TYPES = {
    USER: "user",
    ADMIN: "admin",
} as const;

export const PROJECT_ACCESS_TYPES = {
    MANAGER: "manager",
    TEAM: "team",
    EXTERNAL: "external",
} as const;

export const APPS = {
    DASHBOARD: "dashboard",
    TEAM_RULES: "house_rules",
    ANNOUNCEMENTS: "announcements",
    TEAM_DIRECTORY: "team_directory",
    EXPENSES: "submit_expense_form",
    PASSWORD_MANAGER: "password_manager",
    SALES_MANAGER: "sales_manager",
    QUOTATION_GENERATOR: "quotation_generator",
    POOF_TRACKER: "poof_tracker",
    CASHFLOW_MANAGER: "cashflow_manager",
    PROJECT_MANAGER: "project_manager",
    TIME_MANAGER: "time_manager",
    LEAVE_MANAGER: "leave_manager",
    CLIENT_MANAGER: "client_manager",
} as const;

export const PROJECT_STATUS = {
    ACTIVE: "active",
    COMPLETED: "completed",
} as const;

export const PROJECT_TYPE = {
    RETAINER: "retainer",
    PROJECT: "project",
} as const;

export const TASK_STATUS = {
    NEW: "new",
    IN_PROGRESS: "in_progress",
    FOR_REVIEW: "for_review",
    FOR_REVISION: "for_revision",
    ON_HOLD: "on_hold",
    DELAYED: "delayed",
    CLOSED: "closed",
} as const;

export const LEAD_STATUS = {
    NEW: "new",
    QUALIFIED: "qualified",
    IN_PROGRESS: "in_progress",
    WITH_CLIENT: "with_client",
    WON: "won",
    GHOSTED: "ghosted",
    LOST: "lost",
} as const;

export const LEAD_CLASSIFICATION = {
    RETAINER: "retainer",
    PROJECT: "project",
} as const;

export const LEAD_TYPE = {
    QUOTATION: "quotation",
    PITCH: "pitch",
    TENDER: "tender",
    SALES_DECK: "sales_deck",
} as const;

export const COST_TYPES = {
    FIXED: "fixed",
    SUBSCRIPTION: "subscription",
} as const;

export const RENEWAL_TYPES = {
    ANNUAL: "annual",
    MONTHLY: "monthly",
} as const;

export const BILLING_STATUS = {
    UNBILLED: "unbilled",
    INVOICED: "invoiced",
    PAID: "paid",
} as const;

export const INVOICE_STATUS = {
    NEW: "new",
    HOLD: "hold",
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

export const TIME_ENTRY_CATEGORIES = {
    RETAINERS: "retainers",
    PROJECTS: "projects",
    PITCH: "pitch",
    ADMINISTRATIVE: "administrative",
    STANDBY: "standby",
} as const;

export const TIME_ENTRY_TYPES = {
    TIME_BLOCK: "time_block",
    MEETING: "meeting",
    BILLED_TASK: "billed_task",
    UNBILLED_TASK: "unbilled_task",
    LEAVE: "leave",
} as const;

export const TIME_RECURRENCE_FREQUENCIES = {
    DAILY: "daily",
    WEEKLY: "weekly",
    MONTHLY: "monthly",
    YEARLY: "yearly",
} as const;

export const PASSWORD_ACCESS_TYPES = {
    SHARED_TO_ALL: "shared_to_all",
    SHARED_TO_USERS: "shared_to_users",
    PRIVATE: "private",
} as const;

export const CLIENT_TYPES = {
    RETAINER: "retainer",
    PROJECT: "project",
} as const;

export const CAMPAIGN_LOG_TYPES = {
    STATUS_CHANGE: "status_change",
    SPENT_AMOUNT_CHANGE: "spent_amount_change",
} as const;

export const USER_TYPES = {
    USER: "user",
    ADMIN: "admin",
} as const;

export const EXCLUDED_COST_DEPARTMENTS = {
    EXTERNAL_VENDOR: "External Vendor",
} as const;

export const UPLOAD_STATUSES = {
    PENDING: "pending",
    UPLOADED: "uploaded",
    FAILED: "failed",
} as const;

export const NOTIFICATION_CHANNELS = {
    IN_APP: "in_app",
    EMAIL: "email",
    DISCORD: "discord",
} as const;

export const NOTIFICATION_TYPES = {
    CLIENTS: {
        CLIENT_CREATED: "client_created",
    },
    USERS: {
        NEW_USER_CREATED: "new_user_created",
    },
    PROJECTS: {
        PROJECT_CREATED: "project_created",
        TEAM_MEMBER_ADDED: "team_member_added",
        TEAM_MEMBER_REMOVED: "team_member_removed",
        PROJECT_STATUS_CHANGED: "project_status_changed",
    },
    PASSWORDS: {
        PASSWORD_SHARED: "password_shared",
        PASSWORD_UPDATED: "password_updated",
        PASSWORD_ACCESS_GRANTED: "password_access_granted",
    },
    EXPENSES: {
        NEW_EXPENSE_SUBMISSION: "new_expense_submission",
        EXPENSE_MARKED_AS_PAID: "expense_marked_as_paid",
        EXPENSE_APPROVED: "expense_approved",
    },
    COSTS: {
        COST_ADDED: "cost_added",
        COST_RENEWAL_REMINDER: "cost_renewal_reminder",
    },
    LEADS: {
        LEAD_ASSIGNED: "lead_assigned",
        LEAD_STATUS_CHANGED: "lead_status_changed",
    },
    CAMPAIGNS: {
        CAMPAIGN_CREATED: "campaign_created",
        CAMPAIGN_STATUS_CHANGED: "campaign_status_changed",
    },
    TIME_ENTRIES: {
        TIME_ENTRY_APPROVED: "time_entry_approved",
        TIME_ENTRY_REJECTED: "time_entry_rejected",
    },
    TASKS: {
        TASK_ASSIGNED: "task_assigned",
        TASK_STATUS_CHANGED: "task_status_changed",
    },
    LEAVES: {
        LEAVE_APPLICATION_SUBMITTED: "leave_application_submitted",
        LEAVE_APPROVED: "leave_approved",
        LEAVE_DECLINED: "leave_declined",
        LEAVE_CANCELLED: "leave_cancelled",
        LEAVE_ADDED_BY_ADMIN: "leave_added_by_admin",
        OFF_IN_LIEU_ADDED: "off_in_lieu_added",
        UPCOMING_BIRTHDAY: "upcoming_birthday",
    },
    SUBMISSIONS: {
        SUBMISSION_ANSWERED: "submission_answered",
        RESPONSE_REQUESTED: "response_requested",
    },
    ANNOUNCEMENTS: {
        ANNOUNCEMENT_PUBLISHED: "announcement_published",
        ANNOUNCEMENT_UPDATED: "announcement_updated",
    },
} as const;

export const QUOTATION_PRICING_TYPES = {
    MINIMUM: "minimum",
    SUGGESTED: "suggested",
    AGENCY: "agency",
} as const;

export const QUOTATION_STATUS = {
    PENDING: "pending",
    APPROVED: "approved",
    REJECTED: "rejected",
} as const;

export const LEAVE_TYPES = {
    ANNUAL: "annual",
    NO_PAY: "no_pay",
    MEDICAL: "medical",
    COMPASSIONATE: "compassionate",
    NATIONAL_SERVICE: "national_service",
    CHILDCARE: "childcare",
    TIME_OFF: "time_off",
    OFF_IN_LIEU: "off_in_lieu",
    OTHERS: "others",
} as const;

export const LEAVE_APPLICATION_STATUS = {
    PENDING: "pending",
    APPROVED: "approved",
    DECLINED: "declined",
    CANCELLED: "cancelled",
} as const;

export const LEAVE_TYPES_REQUIRING_DOCUMENT = [
    LEAVE_TYPES.MEDICAL,
    LEAVE_TYPES.COMPASSIONATE,
    LEAVE_TYPES.NATIONAL_SERVICE,
    LEAVE_TYPES.CHILDCARE,
] as const;

export const HALF_DAY_PERIODS = {
    MORNING: "morning",
    AFTERNOON: "afternoon",
} as const;

export const TIME_OFF_START_OPTIONS = ["09:30", "16:30"] as const;

export const TIME_OFF_END_MAP: Record<string, string> = {
    "09:30": "11:30",
    "16:30": "18:30",
};

export const LEAVE_BALANCE_ADJUSTMENT_TYPES = {
    ADD: "add",
    DEDUCT: "deduct",
} as const;

export const ALL_REGIONS_VALUE = "ALL" as const;

export const SUPPORTED_COUNTRIES = {
    SG: "Singapore",
    MY: "Malaysia",
    ID: "Indonesia",
    IN: "India",
    PH: "Philippines",
    VN: "Vietnam",
    TH: "Thailand",
} as const;

export type SupportedCountryCode = keyof typeof SUPPORTED_COUNTRIES;

export const GOOGLE_SYNC_STATUSES = {
    UNSYNCED: "unsynced",
    PENDING: "pending",
    SYNCED: "synced",
    ERROR: "error",
    STALE: "stale",
} as const;

export type GoogleSyncStatus =
    (typeof GOOGLE_SYNC_STATUSES)[keyof typeof GOOGLE_SYNC_STATUSES];

export const GOOGLE_CALENDAR_SYNC_STATUSES = {
    ACTIVE: "active",
    PAUSED: "paused",
    ERROR: "error",
    DISCONNECTED: "disconnected",
} as const;

export type GoogleCalendarSyncStatus =
    (typeof GOOGLE_CALENDAR_SYNC_STATUSES)[keyof typeof GOOGLE_CALENDAR_SYNC_STATUSES];

export const QUEUE_NAMES = {
    SEND_EMAIL: "send-email",
    GOOGLE_CALENDAR_PUSH: "google-calendar-push",
    GOOGLE_CALENDAR_PULL: "google-calendar-pull",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
