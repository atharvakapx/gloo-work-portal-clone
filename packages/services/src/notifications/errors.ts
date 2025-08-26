import type { ErrorType } from "./constants";

// Base notification error class
export class NotificationError extends Error {
    constructor(
        message: string,
        public readonly code: string,
        public readonly retryable: boolean = false,
        public readonly context?: Record<string, unknown>
    ) {
        super(message);
        this.name = "NotificationError";
    }
}

// Delivery-specific error
export class DeliveryError extends NotificationError {
    constructor(
        message: string,
        public readonly deliveryId: string,
        public readonly channel: string,
        public readonly errorType: ErrorType,
        retryable: boolean = false,
        context?: Record<string, unknown>
    ) {
        super(message, `DELIVERY_${errorType.toUpperCase()}`, retryable, {
            deliveryId,
            channel,
            errorType,
            ...context,
        });
        this.name = "DeliveryError";
    }
}

// Email-specific errors
export class EmailDeliveryError extends DeliveryError {
    constructor(
        message: string,
        deliveryId: string,
        errorType: ErrorType,
        public readonly emailAddress?: string,
        retryable: boolean = false
    ) {
        super(message, deliveryId, "email", errorType, retryable, {
            emailAddress,
        });
        this.name = "EmailDeliveryError";
    }
}

// Discord-specific errors
export class DiscordDeliveryError extends DeliveryError {
    constructor(
        message: string,
        deliveryId: string,
        errorType: ErrorType,
        public readonly webhookUrl?: string,
        public readonly httpStatus?: number,
        retryable: boolean = false
    ) {
        super(message, deliveryId, "discord", errorType, retryable, {
            webhookUrl,
            httpStatus,
        });
        this.name = "DiscordDeliveryError";
    }
}

// Rate limiting error
export class RateLimitError extends NotificationError {
    constructor(
        message: string,
        public readonly channel: string,
        public readonly retryAfter?: number // seconds
    ) {
        super(message, "RATE_LIMIT", true, { channel, retryAfter });
        this.name = "RateLimitError";
    }
}

// Validation error
export class ValidationError extends NotificationError {
    constructor(
        message: string,
        public readonly field: string,
        public readonly value?: unknown
    ) {
        super(message, "VALIDATION_ERROR", false, { field, value });
        this.name = "ValidationError";
    }
}

// Configuration error
export class ConfigurationError extends NotificationError {
    constructor(
        message: string,
        public readonly missingConfig: string
    ) {
        super(message, "CONFIGURATION_ERROR", false, { missingConfig });
        this.name = "ConfigurationError";
    }
}

// Utility function to classify errors for retry logic
export function classifyError(error: unknown): {
    errorType: ErrorType;
    retryable: boolean;
    retryAfter?: number;
} {
    if (error instanceof DeliveryError) {
        return {
            errorType: error.errorType,
            retryable: error.retryable,
        };
    }

    if (error instanceof RateLimitError) {
        return {
            errorType: "rate_limit",
            retryable: true,
            retryAfter: error.retryAfter,
        };
    }

    if (
        error instanceof ValidationError ||
        error instanceof ConfigurationError
    ) {
        return {
            errorType: "permanent",
            retryable: false,
        };
    }

    // Unknown errors are treated as transient by default
    if (error instanceof Error) {
        // Check for common transient error patterns
        const message = error.message.toLowerCase();

        if (
            message.includes("timeout") ||
            message.includes("connection") ||
            message.includes("network") ||
            message.includes("econnreset") ||
            message.includes("enotfound")
        ) {
            return {
                errorType: "transient",
                retryable: true,
            };
        }

        // Check for rate limit patterns
        if (
            message.includes("rate limit") ||
            message.includes("too many requests") ||
            message.includes("429")
        ) {
            return {
                errorType: "rate_limit",
                retryable: true,
                retryAfter: 60, // Default 60 seconds
            };
        }
    }

    // Default to permanent error for unknown cases
    return {
        errorType: "permanent",
        retryable: false,
    };
}

// Utility function to calculate exponential backoff delay
export function calculateRetryDelay(
    attempt: number,
    baseDelay: number,
    multiplier: number = 2,
    maxDelay: number = 300 // 5 minutes max
): number {
    const delay = baseDelay * Math.pow(multiplier, attempt - 1);
    return Math.min(delay, maxDelay);
}
