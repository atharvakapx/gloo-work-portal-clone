"use client";

import { useUserNotifications } from "@/hooks/users/useUserNotifications";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import { Bell } from "lucide-react";
import Link from "next/link";

type RecentNotificationsProps = {
    userId: string;
};

export function RecentNotifications({ userId }: RecentNotificationsProps) {
    const { data, isLoading } = useUserNotifications(userId);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bell className="size-5" />
                        Notifications
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading…
                    </div>
                </CardContent>
            </Card>
        );
    }

    const notifications = data ?? [];
    const unreadCount = notifications.filter(
        (n) => n.status === "delivered"
    ).length;

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Bell className="size-5" />
                    Notifications
                    {unreadCount > 0 && (
                        <span className="bg-primary/10 text-primary ml-auto rounded-full px-2 py-0.5 text-xs font-medium">
                            {unreadCount} new
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {notifications.length === 0 ? (
                    <DashboardEmptyState message="No notifications" />
                ) : (
                    <div className="flex flex-col gap-2">
                        {notifications.slice(0, 5).map((notification) => (
                            <div
                                key={notification.id}
                                className={`rounded-lg p-3 ${
                                    notification.status === "delivered"
                                        ? `bg-primary/5${notification.link ? "hover:bg-primary/10 transition-colors" : ""}`
                                        : `bg-muted/50${notification.link ? "hover:bg-muted transition-colors" : ""}`
                                }`}
                            >
                                {notification.link ? (
                                    <Link
                                        href={notification.link}
                                        className="flex flex-col gap-1"
                                    >
                                        <span className="text-foreground line-clamp-1 text-sm font-medium">
                                            {notification.title}
                                        </span>
                                        {notification.description && (
                                            <span className="text-muted-foreground line-clamp-1 text-xs">
                                                {notification.description}
                                            </span>
                                        )}
                                        <span className="text-muted-foreground text-xs">
                                            {formatTimeAgo(
                                                notification.createdAt
                                            )}
                                        </span>
                                    </Link>
                                ) : (
                                    <div className="flex flex-col gap-1">
                                        <span className="text-foreground line-clamp-1 text-sm font-medium">
                                            {notification.title}
                                        </span>
                                        {notification.description && (
                                            <span className="text-muted-foreground line-clamp-1 text-xs">
                                                {notification.description}
                                            </span>
                                        )}
                                        <span className="text-muted-foreground text-xs">
                                            {formatTimeAgo(
                                                notification.createdAt
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                        {notifications.length > 5 && (
                            <Link
                                href="/dashboard"
                                className="text-primary mt-2 text-center text-sm hover:underline"
                            >
                                View all notifications
                            </Link>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
