"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { ScrollArea } from "@gloo-work-portal/ui/components/scroll-area";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import {
    Bell,
    CheckCheck,
    DollarSign,
    FileText,
    Settings,
    UserPlus,
} from "lucide-react";
import { useState } from "react";

type NotificationType =
    | "user_created"
    | "expense_approved"
    | "lead_assigned"
    | "project_updated"
    | "system";

type Notification = {
    id: string;
    type: NotificationType;
    title: string;
    description?: string;
    createdAt: Date;
    isRead: boolean;
    link?: string;
};

// Dummy data based on the schema
const DUMMY_NOTIFICATIONS: Notification[] = [
    {
        id: "notif_1",
        type: "user_created",
        title: "New Team Member",
        description: "Sarah Johnson has joined the team",
        createdAt: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
        isRead: false,
        link: "/dashboard/users",
    },
    {
        id: "notif_2",
        type: "expense_approved",
        title: "Expense Approved",
        description: "Your expense claim of $450.00 has been approved",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        isRead: false,
        link: "/dashboard/expenses",
    },
    {
        id: "notif_3",
        type: "lead_assigned",
        title: "New Lead Assigned",
        description: "You've been assigned to follow up with Acme Corp",
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
        isRead: true,
        link: "/dashboard/leads",
    },
    {
        id: "notif_4",
        type: "project_updated",
        title: "Project Milestone Completed",
        description: "Website Redesign project has reached 75% completion",
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        isRead: true,
        link: "/dashboard/projects",
    },
    {
        id: "notif_5",
        type: "system",
        title: "System Maintenance",
        description: "Scheduled maintenance on Sunday, 2:00 AM - 4:00 AM",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        isRead: true,
    },
];

function getNotificationIcon(type: NotificationType) {
    switch (type) {
        case "user_created":
            return <UserPlus className="size-4 text-blue-500" />;
        case "expense_approved":
            return <DollarSign className="size-4 text-green-500" />;
        case "lead_assigned":
            return <FileText className="size-4 text-purple-500" />;
        case "project_updated":
            return <CheckCheck className="size-4 text-orange-500" />;
        case "system":
            return <Settings className="size-4 text-gray-500" />;
        default:
            return <Bell className="size-4" />;
    }
}

function formatTimeAgo(date: Date): string {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
        return "just now";
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
        return `${diffInMinutes}m ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
        return `${diffInHours}h ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
        return `${diffInDays}d ago`;
    }

    return date.toLocaleDateString();
}

type NotificationItemProps = {
    notification: Notification;
    onMarkAsRead: (id: string) => void;
};

function NotificationItem({
    notification,
    onMarkAsRead,
}: NotificationItemProps) {
    return (
        <button
            onClick={() => {
                if (!notification.isRead) {
                    onMarkAsRead(notification.id);
                }
                if (notification.link) {
                    window.location.href = notification.link;
                }
            }}
            className={cn(
                "hover:bg-accent flex w-full gap-3 rounded-lg p-3 text-left transition-colors",
                !notification.isRead && "bg-accent/50"
            )}
        >
            {/* Icon */}
            <div className="bg-accent flex size-9 shrink-0 items-center justify-center rounded-full">
                {getNotificationIcon(notification.type)}
            </div>

            {/* Content */}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                    <h4
                        className={cn(
                            "text-sm font-medium",
                            !notification.isRead && "font-semibold"
                        )}
                    >
                        {notification.title}
                    </h4>
                    {!notification.isRead && (
                        <div className="mt-1 size-2 shrink-0 rounded-full bg-blue-500" />
                    )}
                </div>
                {notification.description && (
                    <p className="text-muted-foreground line-clamp-2 text-xs">
                        {notification.description}
                    </p>
                )}
                <span className="text-muted-foreground text-xs">
                    {formatTimeAgo(notification.createdAt)}
                </span>
            </div>
        </button>
    );
}

export function Notifications() {
    const [notifications, setNotifications] =
        useState<Notification[]>(DUMMY_NOTIFICATIONS);
    const [isOpen, setIsOpen] = useState(false);

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    const handleMarkAsRead = (id: string) => {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
    };

    const handleMarkAllAsRead = () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="size-5" />
                    {unreadCount > 0 && (
                        <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="end">
                <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold">Notifications</h3>
                        {unreadCount > 0 && (
                            <span className="bg-accent text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                                {unreadCount} new
                            </span>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleMarkAllAsRead}
                            className="h-auto px-2 py-1 text-xs"
                        >
                            Mark all as read
                        </Button>
                    )}
                </div>

                <Separator />

                <ScrollArea className="h-[420px]">
                    <div className="flex flex-col gap-1 p-2">
                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <Bell className="text-muted-foreground size-12" />
                                <p className="text-muted-foreground mt-4 text-sm">
                                    No notifications yet
                                </p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <NotificationItem
                                    key={notification.id}
                                    notification={notification}
                                    onMarkAsRead={handleMarkAsRead}
                                />
                            ))
                        )}
                    </div>
                </ScrollArea>

                <Separator />

                <div className="p-2">
                    <Button
                        variant="ghost"
                        className="w-full justify-center text-sm"
                        onClick={() => {
                            setIsOpen(false);
                            // Navigate to notifications page if you create one
                            // window.location.href = "/dashboard/notifications";
                        }}
                    >
                        View all notifications
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
