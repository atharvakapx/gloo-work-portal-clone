import { db } from "@gloo-work-portal/db";
import { notificationRecipientTable } from "@gloo-work-portal/db/schemas";
import { API_ENV } from "@gloo-work-portal/env/api";
import { eq } from "drizzle-orm";
import type { Job } from "../queue";
import { DELIVERY_STATUS } from "./constants";
import {
    DiscordDeliveryError,
    EmailDeliveryError,
    classifyError,
} from "./errors";

// Type definitions for job data
type EmailNotificationData = {
    notificationId: string;
    recipientId: string;
    deliveryId: string;
    recipient: { userId?: string; email?: string; discordUserId?: string };
    title: string;
    description?: string;
    link?: string;
    metadata?: Record<string, unknown>;
};

type DiscordNotificationData = {
    notificationId: string;
    recipientId: string;
    deliveryId: string;
    recipient: { userId?: string; email?: string; discordUserId?: string };
    title: string;
    description?: string;
    link?: string;
    metadata?: Record<string, unknown>;
};

// Email notification processor
export async function processEmailNotification(
    job: Job<EmailNotificationData>
) {
    const { notificationId, deliveryId, recipient } = job.data;

    try {
        console.log(`📧 Sending email notification ${notificationId}`);

        const emailAddress = recipient.email;
        if (!emailAddress) {
            throw new EmailDeliveryError(
                "No email address provided",
                deliveryId,
                "permanent",
                undefined,
                false
            );
        }

        // TODO: Integrate with your email service (Resend, SendGrid, etc.)
        // const resend = new Resend(API_ENV.RESEND_API_KEY);
        // await resend.emails.send({
        //     from: 'notifications@gloo.work',
        //     to: emailAddress,
        //     subject: job.data.title,
        //     html: job.data.description || '',
        // });

        // Simulate processing time for demo
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await job.progress(50);
        await new Promise((resolve) => setTimeout(resolve, 500));
        await job.progress(100);

        // Update delivery status
        await updateDeliveryStatus(deliveryId, DELIVERY_STATUS.SENT);

        console.log(
            `✅ Email notification ${notificationId} sent to ${emailAddress}`
        );
    } catch (error: unknown) {
        const { errorType, retryable } = classifyError(error);
        const errorMessage =
            error instanceof Error ? error.message : String(error);

        console.error(
            `❌ Email notification ${notificationId} failed:`,
            errorMessage,
            { errorType, retryable }
        );

        await updateDeliveryStatus(
            deliveryId,
            DELIVERY_STATUS.FAILED,
            errorMessage
        );

        if (!retryable) {
            console.log(
                `🚫 Email delivery ${deliveryId} marked as permanently failed`
            );
            return; // Don't retry permanent failures
        }

        throw error; // Queue will retry for retryable errors
    }
}

// Discord notification processor
export async function processDiscordNotification(
    job: Job<DiscordNotificationData>
) {
    const { notificationId, deliveryId, title, description, link } = job.data;

    try {
        console.log(`💬 Sending Discord notification ${notificationId}`);

        const webhookUrl = API_ENV.DISCORD_WEBHOOK_URL;
        if (!webhookUrl) {
            throw new DiscordDeliveryError(
                "Discord webhook URL not configured",
                deliveryId,
                "permanent",
                undefined,
                undefined,
                false
            );
        }

        await job.progress(25);

        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                content: title,
                embeds: [
                    {
                        description,
                        url: link,
                        color: 0x5865f2,
                        timestamp: new Date().toISOString(),
                    },
                ],
            }),
        });

        await job.progress(75);

        if (!response.ok) {
            const isRetryable =
                response.status >= 500 || response.status === 429;
            throw new DiscordDeliveryError(
                `Discord webhook failed: ${response.statusText}`,
                deliveryId,
                response.status === 429
                    ? "rate_limit"
                    : isRetryable
                      ? "transient"
                      : "permanent",
                webhookUrl,
                response.status,
                isRetryable
            );
        }

        await job.progress(100);

        // Update delivery status
        await updateDeliveryStatus(deliveryId, DELIVERY_STATUS.SENT);

        console.log(`✅ Discord notification ${notificationId} sent`);
    } catch (error: unknown) {
        const { errorType, retryable } = classifyError(error);
        const errorMessage =
            error instanceof Error ? error.message : String(error);

        console.error(
            `❌ Discord notification ${notificationId} failed:`,
            errorMessage,
            { errorType, retryable }
        );

        await updateDeliveryStatus(
            deliveryId,
            DELIVERY_STATUS.FAILED,
            errorMessage
        );

        if (!retryable) {
            console.log(
                `🚫 Discord delivery ${deliveryId} marked as permanently failed`
            );
            return; // Don't retry permanent failures
        }

        throw error; // Queue will retry for retryable errors
    }
}

// Helper function to update delivery status
async function updateDeliveryStatus(
    deliveryId: string,
    status: (typeof DELIVERY_STATUS)[keyof typeof DELIVERY_STATUS],
    errorMessage?: string
) {
    const updateData = {
        status,
        ...(status === DELIVERY_STATUS.SENT && { sentAt: new Date() }),
        ...(status === DELIVERY_STATUS.DELIVERED && {
            deliveredAt: new Date(),
        }),
        ...(status === DELIVERY_STATUS.READ && { readAt: new Date() }),
        ...(status === DELIVERY_STATUS.FAILED && {
            failedAt: new Date(),
            errorMessage,
        }),
    };

    await db
        .update(notificationRecipientTable)
        .set(updateData)
        .where(eq(notificationRecipientTable.id, deliveryId));
}
