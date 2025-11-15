"use client";

import { useMarkAllNotificationsAsRead } from "@/hooks/notifications/useMarkAllNotificationsAsRead";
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

    const { mutateAsync } = useMarkAllNotificationsAsRead();

    // Calculate unread count
    const unreadCount = notifications.filter(
        (n) => n.status === "delivered"
    ).length;

    // Auto mark all as read when opening the popover
    async function handleOpenChange(open: boolean) {
        setIsOpen(open);

        // Mark all as read when opening if there are unread notifications
        if (!open || !userId || unreadCount <= 0) {
            return;
        }

        try {
            const response = await mutateAsync(userId);

            if (!response.success) {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error("Failed to mark all notifications as read", error);
        }
    }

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
                    <NotificationList notifications={notifications} />
                )}
            </PopoverContent>
        </Popover>
    );
}
