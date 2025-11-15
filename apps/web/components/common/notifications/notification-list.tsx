import type { Notification } from "@gloo-work-portal/api-types";
import { ScrollArea } from "@gloo-work-portal/ui/components/scroll-area";
import { Bell } from "lucide-react";
import { NotificationItem } from "./notification-item";

type NotificationListProps = {
    notifications: Notification[];
    onMarkAsRead: (id: string) => void;
};

export function NotificationList({
    notifications,
    onMarkAsRead,
}: NotificationListProps) {
    if (notifications.length === 0) {
        return (
            <div className="flex h-[420px] flex-col items-center justify-center">
                <Bell className="text-muted-foreground size-12" />
                <p className="text-muted-foreground mt-4 text-sm">
                    No notifications yet
                </p>
            </div>
        );
    }

    return (
        <ScrollArea className="h-[420px]">
            <div className="flex flex-col gap-1 p-2">
                {notifications.map((notification) => (
                    <NotificationItem
                        key={notification.id}
                        notification={notification}
                        onMarkAsRead={onMarkAsRead}
                    />
                ))}
            </div>
        </ScrollArea>
    );
}
