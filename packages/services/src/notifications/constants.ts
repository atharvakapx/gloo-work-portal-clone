// Notification system configuration constants
export const NOTIFICATION_CONFIG = {
    // Retry configuration
    MAX_RETRIES: 3,
    RETRY_DELAY_BASE: 30, // seconds
    RETRY_BACKOFF_MULTIPLIER: 2,

    // Processing configuration
    BATCH_SIZE: 100,
    MAX_CONCURRENT_JOBS: 5,

    // Cleanup configuration
    CLEANUP_AFTER_DAYS: 30,
    ARCHIVE_AFTER_DAYS: 90,

    // Rate limiting
    MAX_NOTIFICATIONS_PER_USER_PER_HOUR: 50,
    MAX_EMAIL_SENDS_PER_MINUTE: 100,

    // Timeouts
    EMAIL_TIMEOUT_SECONDS: 30,
    DISCORD_TIMEOUT_SECONDS: 15,

    // Default values
    DEFAULT_PRIORITY: 10,
    DEFAULT_FROM_EMAIL: "notifications@gloo.work",
    DEFAULT_REPLY_TO_EMAIL: "no-reply@gloo.work",
} as const;

// Delivery status types
export const DELIVERY_STATUS = {
    PENDING: "pending",
    SENT: "sent",
    FAILED: "failed",
    DELIVERED: "delivered",
    READ: "read",
} as const;

export type DeliveryStatus =
    (typeof DELIVERY_STATUS)[keyof typeof DELIVERY_STATUS];

// Priority levels for notifications
export const NOTIFICATION_PRIORITY = {
    LOW: 1,
    MEDIUM: 10,
    HIGH: 50,
    URGENT: 100,
} as const;

export type NotificationPriority =
    (typeof NOTIFICATION_PRIORITY)[keyof typeof NOTIFICATION_PRIORITY];

// Channel-specific configuration
export const CHANNEL_CONFIG = {
    EMAIL: {
        MAX_RETRIES: 3,
        TIMEOUT: 30,
        BATCH_SIZE: 50,
    },
    DISCORD: {
        MAX_RETRIES: 2,
        TIMEOUT: 15,
        BATCH_SIZE: 20,
    },
    IN_APP: {
        MAX_RETRIES: 1,
        TIMEOUT: 5,
        BATCH_SIZE: 100,
    },
} as const;

// Error classification for better retry logic
export const ERROR_TYPES = {
    TRANSIENT: "transient", // Retry-able errors
    PERMANENT: "permanent", // Non-retry-able errors
    RATE_LIMIT: "rate_limit", // Rate limit errors
} as const;

export type ErrorType = (typeof ERROR_TYPES)[keyof typeof ERROR_TYPES];
