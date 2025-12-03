import { ValidationError } from "./errors";
import type { NotificationRecipient } from "./service";

// Email validation regex (basic)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Discord user ID validation (snowflake pattern)
// const DISCORD_USER_ID_REGEX = /^\d{17,19}$/;

/**
 * Validates a notification recipient
 * @param recipient The recipient to validate
 * @throws ValidationError if recipient is invalid
 */
export function validateRecipient(recipient: NotificationRecipient): void {
    // Check that at least one identifier is provided
    // DISABLED: Discord notifications are not supported for now, so discordUserId is not required
    if (!recipient.userId && !recipient.email) {
        throw new ValidationError(
            "Recipient must have at least one identifier (userId or email)",
            "recipient",
            recipient
        );
    }

    // Validate email format if provided
    if (recipient.email && !EMAIL_REGEX.test(recipient.email)) {
        throw new ValidationError(
            "Invalid email format",
            "email",
            recipient.email
        );
    }

    // Validate Discord user ID format if provided
    // DISABLED: Discord notifications are not supported for now
    // if (
    //     recipient.discordUserId &&
    //     !DISCORD_USER_ID_REGEX.test(recipient.discordUserId)
    // ) {
    //     throw new ValidationError(
    //         "Invalid Discord user ID format (must be a valid snowflake)",
    //         "discordUserId",
    //         recipient.discordUserId
    //     );
    // }

    // Validate user ID format if provided (assuming your ID format)
    if (recipient.userId && !recipient.userId.startsWith("usr_")) {
        throw new ValidationError(
            "Invalid user ID format (must start with 'usr_')",
            "userId",
            recipient.userId
        );
    }
}

/**
 * Validates multiple recipients
 * @param recipients Array of recipients to validate
 * @throws ValidationError if any recipient is invalid
 */
export function validateRecipients(recipients: NotificationRecipient[]): void {
    if (!recipients || recipients.length === 0) {
        throw new ValidationError(
            "At least one recipient is required",
            "recipients",
            recipients
        );
    }

    if (recipients.length > 1000) {
        throw new ValidationError(
            "Too many recipients (max 1000 per notification)",
            "recipients",
            recipients.length
        );
    }

    recipients.forEach((recipient, index) => {
        try {
            validateRecipient(recipient);
        } catch (error) {
            if (error instanceof ValidationError) {
                throw new ValidationError(
                    `Invalid recipient at index ${index}: ${error.message}`,
                    `recipients[${index}]`,
                    recipient
                );
            }
            throw error;
        }
    });
}

/**
 * Validates notification title
 * @param title The title to validate
 * @throws ValidationError if title is invalid
 */
export function validateTitle(title: string): void {
    if (!title || title.trim().length === 0) {
        throw new ValidationError(
            "Notification title is required",
            "title",
            title
        );
    }

    if (title.length > 255) {
        throw new ValidationError(
            "Notification title too long (max 255 characters)",
            "title",
            title
        );
    }
}

/**
 * Validates notification description
 * @param description The description to validate
 * @throws ValidationError if description is invalid
 */
export function validateDescription(description?: string): void {
    if (description && description.length > 2000) {
        throw new ValidationError(
            "Notification description too long (max 2000 characters)",
            "description",
            description
        );
    }
}

/**
 * Validates notification link
 * @param link The link to validate
 * @throws ValidationError if link is invalid
 */
export function validateLink(link?: string): void {
    if (link) {
        try {
            new URL(link);
        } catch {
            throw new ValidationError(
                "Invalid URL format for notification link",
                "link",
                link
            );
        }

        if (link.length > 2000) {
            throw new ValidationError(
                "Notification link too long (max 2000 characters)",
                "link",
                link
            );
        }
    }
}

/**
 * Validates notification metadata
 * @param metadata The metadata to validate
 * @throws ValidationError if metadata is invalid
 */
export function validateMetadata(metadata?: Record<string, unknown>): void {
    if (metadata) {
        const serialized = JSON.stringify(metadata);

        if (serialized.length > 10000) {
            throw new ValidationError(
                "Notification metadata too large (max 10KB when serialized)",
                "metadata",
                metadata
            );
        }

        // Check for valid JSON serialization
        try {
            JSON.parse(serialized);
        } catch {
            throw new ValidationError(
                "Notification metadata must be JSON serializable",
                "metadata",
                metadata
            );
        }
    }
}

/**
 * Sanitizes and normalizes an email address
 * @param email The email to sanitize
 * @returns Normalized email address
 */
export function sanitizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

/**
 * Sanitizes and normalizes a Discord user ID
 * @param discordUserId The Discord user ID to sanitize
 * @returns Normalized Discord user ID
 */
export function sanitizeDiscordUserId(discordUserId: string): string {
    return discordUserId.trim();
}

/**
 * Batch validation for notification data
 * @param data The notification data to validate
 * @throws ValidationError if any data is invalid
 */
export function validateNotificationData(data: {
    recipients: NotificationRecipient[];
    title: string;
    description?: string;
    link?: string;
    metadata?: Record<string, unknown>;
}): void {
    validateRecipients(data.recipients);
    validateTitle(data.title);
    validateDescription(data.description);
    validateLink(data.link);
    validateMetadata(data.metadata);
}
