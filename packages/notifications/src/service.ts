import { db } from "@gloo-work-portal/db";
import {
    notificationRecipientTable,
    notificationTable,
    users,
} from "@gloo-work-portal/db/schemas";
import type {
    NotificationChannelValue,
    NotificationTypeValue,
} from "@gloo-work-portal/types/db";

import { generateUniqueId } from "@gloo-work-portal/utils/general";
import { eq, inArray } from "drizzle-orm";
import { getQueueService } from "@gloo-work-portal/queue";
import { NOTIFICATION_CONFIG, NOTIFICATION_PRIORITY } from "./constants";
import { validateNotificationData } from "./validation";

type NotificationChannel = NotificationChannelValue;

export interface SendNotificationOptions {
    type: NotificationTypeValue;
    title: string;
    description?: string;
    link?: string;
    metadata?: Record<string, unknown>;
    triggeredByUserId?: string;
    priority?: "low" | "medium" | "high" | "urgent";
    channels?: NotificationChannel[];
    delay?: number; // Delay in seconds
    notificationId?: string; // Optional pre-generated notification ID for idempotency
}

export interface NotificationRecipient {
    userId?: string;
    email?: string;
    discordUserId?: string;
}

export class NotificationService {
    private queue = getQueueService();

    // Send notification to a single user
    async sendToUser(userId: string, options: SendNotificationOptions) {
        // Fetch user details from database
        const userDetails = await this.fetchUserDetails([userId]);

        if (userDetails.length === 0) {
            throw new Error(`User not found: ${userId}`);
        }

        return this.send(userDetails, options);
    }

    // Send notification to multiple users
    async sendToUsers(userIds: string[], options: SendNotificationOptions) {
        // Fetch user details from database
        const userDetails = await this.fetchUserDetails(userIds);

        if (userDetails.length === 0) {
            throw new Error("No valid users found");
        }

        return this.send(userDetails, options);
    }

    // Send notification to email addresses (external recipients)
    async sendToEmails(emails: string[], options: SendNotificationOptions) {
        return this.send(
            emails.map((email) => ({ email })),
            options
        );
    }

    // Fetch user details from database
    private async fetchUserDetails(
        userIds: string[]
    ): Promise<NotificationRecipient[]> {
        const usersData = await db
            .select({
                id: users.id,
                email: users.email,
                discordUsername: users.discordUsername,
            })
            .from(users)
            .where(inArray(users.id, userIds));

        return usersData.map((user) => ({
            userId: user.id,
            email: user.email,
            discordUserId: user.discordUsername || undefined,
        }));
    }

    // Main send method
    async send(
        recipients: NotificationRecipient[],
        options: SendNotificationOptions
    ) {
        // Validate input data
        validateNotificationData({
            recipients,
            title: options.title,
            description: options.description,
            link: options.link,
            metadata: options.metadata,
        });
        // Generate or use provided notification ID for idempotency
        const notificationId = options.notificationId || generateUniqueId();

        const transactionResult = await db.transaction(async (tx) => {
            // Check for existing notification (idempotency)
            if (options.notificationId) {
                const existing = await tx
                    .select()
                    .from(notificationTable)
                    .where(eq(notificationTable.id, options.notificationId))
                    .limit(1);

                if (existing.length > 0) {
                    // Return existing notification result
                    console.log(
                        `📌 Idempotent notification ${options.notificationId} already exists`
                    );
                    const recipients = await tx
                        .select()
                        .from(notificationRecipientTable)
                        .where(
                            eq(
                                notificationRecipientTable.notificationId,
                                options.notificationId
                            )
                        );

                    return {
                        result: {
                            notificationId: existing[0].id,
                            recipientCount: recipients.length,
                            recipientIds: recipients.map((r) => r.id),
                            deliveryIds: recipients.map((r) => r.id),
                            queuedJobs: 0, // Already queued
                            jobIds: recipients
                                .map((r) => r.jobId)
                                .filter(Boolean),
                            success: true,
                            message:
                                "Notification already processed (idempotent)",
                        },
                        jobsToQueue: [], // No jobs to queue for existing notification
                    };
                }
            }

            // 1. Create the notification record with pre-generated ID
            const [notification] = await tx
                .insert(notificationTable)
                .values({
                    id: notificationId,
                    type: options.type,
                    title: options.title,
                    description: options.description,
                    link: options.link,
                    metadata: options.metadata,
                    triggeredByUserId: options.triggeredByUserId,
                })
                .returning();

            // 2. Create recipient records for each recipient and channel
            const jobs = [];
            const recipientRecords = [];

            for (const recipient of recipients) {
                const enabledChannels = this.getEnabledChannels(
                    [recipient],
                    options.type,
                    options.channels
                );

                // Create recipient records for each enabled channel (combines recipient + delivery)
                for (const channel of enabledChannels) {
                    // Pre-generate job ID for non-in-app channels to avoid race conditions
                    const jobId =
                        channel !== "in_app" ? generateUniqueId() : null;

                    const [recipientRecord] = await tx
                        .insert(notificationRecipientTable)
                        .values({
                            notificationId: notification.id,
                            // Recipient identification
                            userId: recipient.userId,
                            email: recipient.email,
                            discordUserId: recipient.discordUserId,
                            // Delivery details
                            channel,
                            status:
                                channel === "in_app" ? "delivered" : "pending",
                            deliveredAt:
                                channel === "in_app" ? new Date() : null,
                            jobId, // Include pre-generated job ID
                        })
                        .returning();

                    recipientRecords.push(recipientRecord);

                    // Queue jobs for non-in-app channels
                    if (channel !== "in_app" && jobId) {
                        const jobData = {
                            notificationId: notification.id,
                            recipientId: recipientRecord.id,
                            deliveryId: recipientRecord.id,
                            channel,
                            recipient,
                            title: options.title,
                            description: options.description,
                            link: options.link,
                            metadata: options.metadata,
                        };

                        const jobOptions = {
                            priority: this.getPriority(options.priority),
                            delay: options.delay,
                            retries: 3,
                        };

                        // Store job info to queue after transaction commits
                        jobs.push({
                            recipientId: recipientRecord.id,
                            deliveryId: recipientRecord.id,
                            channel,
                            jobId,
                            jobData,
                            jobOptions,
                            queueName: `send-${channel}`,
                        });
                    }
                }
            }

            // Prepare result before transaction commits
            const result = {
                notificationId: notification.id,
                recipientCount: recipients.length,
                recipientIds: recipientRecords.map((r) => r.id),
                deliveryIds: recipientRecords.map((r) => r.id),
                queuedJobs: jobs.length,
                jobIds: jobs.map((j) => j.jobId),
                success: true,
                message: "Notification created successfully",
            };

            return { result, jobsToQueue: jobs };
        });

        // Queue jobs AFTER transaction commits to avoid race conditions
        const jobsToQueue = transactionResult.jobsToQueue || [];
        if (jobsToQueue.length > 0) {
            console.log(`🔄 Attempting to queue ${jobsToQueue.length} jobs...`);

            try {
                const queuePromises = jobsToQueue.map(async (job) => {
                    console.log(
                        `🚀 Queuing job: ${job.queueName} with ID: ${job.jobId}`
                    );
                    return await this.queue.addJob(job.queueName, job.jobData, {
                        ...job.jobOptions,
                        id: job.jobId, // Use pre-generated ID
                    });
                });

                // Wait for all jobs to be queued
                const jobIds = await Promise.all(queuePromises);

                console.log(
                    `📤 Successfully queued ${jobsToQueue.length} notification jobs for ${recipients.length} recipients`
                );
                console.log(`   Job IDs returned: ${jobIds.join(", ")}`);
            } catch (error) {
                console.error("❌ Failed to queue notification jobs:", error);
                throw error;
            }
        }

        // Return the clean result without internal job data
        return transactionResult.result;
    }

    // Get enabled channels for a specific recipient
    private getEnabledChannels(
        recipients: NotificationRecipient[],
        _notificationType: NotificationTypeValue,
        requestedChannels?: NotificationChannel[]
    ): NotificationChannel[] {
        // All channels are enabled by default - no need for database lookups
        // DISABLED: Discord notifications are not supported for now
        const allChannels: NotificationChannel[] = [
            "in_app",
            "email",
            // "discord", // DISABLED: Discord notifications not supported
        ];

        // If specific channels are requested, use those (but always include in_app)
        if (requestedChannels && requestedChannels.length > 0) {
            const filtered = requestedChannels.filter((channel) =>
                allChannels.includes(channel)
            );
            // Ensure in_app is always included
            return filtered.includes("in_app")
                ? filtered
                : ["in_app", ...filtered];
        }

        // For external recipients (email/discord only), exclude in_app if they don't have userId
        const hasUsers = recipients.some((r) => r.userId);
        if (!hasUsers) {
            return ["email"]; // Default to email for external recipients
        }

        // For users, enable all channels by default
        return allChannels;
    }

    // Convert priority to queue priority (higher number = higher priority)
    private getPriority(
        priority?: "low" | "medium" | "high" | "urgent"
    ): number {
        switch (priority) {
            case "urgent":
                return NOTIFICATION_PRIORITY.URGENT;
            case "high":
                return NOTIFICATION_PRIORITY.HIGH;
            case "medium":
                return NOTIFICATION_PRIORITY.MEDIUM;
            case "low":
                return NOTIFICATION_PRIORITY.LOW;
            default:
                return NOTIFICATION_CONFIG.DEFAULT_PRIORITY;
        }
    }

    // Utility methods
    async sendInstant(
        recipients: NotificationRecipient[],
        options: Omit<SendNotificationOptions, "delay">
    ) {
        return this.send(recipients, { ...options, delay: 0 });
    }

    async sendScheduled(
        recipients: NotificationRecipient[],
        scheduledFor: Date,
        options: SendNotificationOptions
    ) {
        const delay = Math.max(0, (scheduledFor.getTime() - Date.now()) / 1000);
        return this.send(recipients, { ...options, delay });
    }

    async sendBatch(userIds: string[], options: SendNotificationOptions) {
        // Fetch user details from database
        const userDetails = await this.fetchUserDetails(userIds);
        if (userDetails.length === 0) {
            throw new Error("No valid users found");
        }
        return this.send(userDetails, options);
    }
}

// Export singleton instance
export const notificationService = new NotificationService();
