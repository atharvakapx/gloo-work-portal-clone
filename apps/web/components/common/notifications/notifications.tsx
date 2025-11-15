"use client";

import { useMarkAllNotificationsAsRead } from "@/hooks/notifications/useMarkAllNotificationsAsRead";
import { useMarkNotificationAsRead } from "@/hooks/notifications/useMarkNotificationAsRead";
import { useUserNotifications } from "@/hooks/users/useUserNotifications";
import { useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { Bell } from "lucide-react";
import { useState } from "react";
import { NotificationList } from "./notification-list";

export function Notifications() {
    const [isOpen, setIsOpen] = useState(false);
    const { data: session } = useSession();
    const userId = session?.user?.id;

    // Fetch notifications
    const { data: notifications = [], isLoading } = useUserNotifications(
        userId || ""
    );

    // Mutations
    const { mutateAsync: markAsReadMutation } = useMarkNotificationAsRead();
    const { mutateAsync: markAllAsReadMutation } =
        useMarkAllNotificationsAsRead();

    // Calculate unread count
    const unreadCount = notifications.filter(
        (n) => n.status === "delivered"
    ).length;

    const handleMarkAsRead = (notificationId: string) => {
        if (!userId) return;
        markAsReadMutation({ userId, notificationId });
    };

    // Auto mark all as read when opening the popover
    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);

        // Mark all as read when opening if there are unread notifications
        if (open && userId && unreadCount > 0) {
            markAllAsReadMutation(userId);
        }
    };

    if (!userId) return null;

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="size-5" />
                    {unreadCount > 0 && (
                        <span className="bg-primary text-primary-foreground absolute right-1 top-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="end">
                {/* Header */}
                <div className="flex items-center justify-between p-4">
                    <h3 className="font-semibold">Notifications</h3>
                </div>

                <Separator />

                {/* Notification List */}
                {isLoading ? (
                    <div className="flex h-[420px] items-center justify-center">
                        <PageLoading />
                    </div>
                ) : (
                    <NotificationList
                        notifications={notifications}
                        onMarkAsRead={handleMarkAsRead}
                    />
                )}
            </PopoverContent>
        </Popover>
    );
}
