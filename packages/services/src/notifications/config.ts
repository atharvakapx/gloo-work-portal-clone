// Hardcoded notification channel configurations
import { API_ENV } from "@gloo-work-portal/env/api";
import type { NotificationChannelValue } from "@gloo-work-portal/types/db";

type NotificationChannel = NotificationChannelValue;

export interface ChannelConfig {
    type: NotificationChannel;
    name: string;
    enabled: boolean;
    config?: {
        webhookUrl?: string;
        emailFrom?: string;
        emailReplyTo?: string;
    };
}

// Hardcoded channel configurations
export const NOTIFICATION_CHANNELS: Record<NotificationChannel, ChannelConfig> =
    {
        in_app: {
            type: "in_app",
            name: "In-App Notifications",
            enabled: true,
        },
        email: {
            type: "email",
            name: "Email",
            enabled: true,
            config: {
                emailFrom: "notifications@gloo.work",
                emailReplyTo: "no-reply@gloo.work",
            },
        },
        discord: {
            type: "discord",
            name: "Discord",
            enabled: !!API_ENV.DISCORD_WEBHOOK_URL,
            config: {
                webhookUrl: API_ENV.DISCORD_WEBHOOK_URL,
            },
        },
    };

// Get enabled channels
export function getEnabledChannels(): NotificationChannel[] {
    return Object.entries(NOTIFICATION_CHANNELS)
        .filter(([, config]) => config.enabled)
        .map(([channel]) => channel as NotificationChannel);
}

// Check if a channel is enabled
export function isChannelEnabled(channel: NotificationChannel): boolean {
    return NOTIFICATION_CHANNELS[channel]?.enabled ?? false;
}

// Get channel configuration
export function getChannelConfig(
    channel: NotificationChannel
): ChannelConfig | undefined {
    return NOTIFICATION_CHANNELS[channel];
}
