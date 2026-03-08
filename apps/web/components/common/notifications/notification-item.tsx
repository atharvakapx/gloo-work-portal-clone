import type { Notification } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { useRouter } from "next/navigation";
import { NotificationIcon } from "./notification-icon";

type NotificationItemProps = {
    notification: Notification;
};

export function NotificationItem({ notification }: NotificationItemProps) {
    const isUnread = notification.status === "delivered";
    const router = useRouter();

    return (
        <button
            type="button"
            onClick={() => {
                if (notification.link) {
                    try {
                        const url = new URL(notification.link);
                        router.push(url.pathname + url.search + url.hash);
                    } catch {
                        router.push(notification.link);
                    }
                }
            }}
            className={cn(
                "hover:bg-accent flex w-full gap-3 rounded-lg p-3 text-left transition-colors",
                isUnread && "bg-accent/50"
            )}
        >
            {/* Icon */}
            <div className="bg-accent flex size-9 shrink-0 items-center justify-center rounded-full">
                <NotificationIcon type={notification.type} />
            </div>

            {/* Content */}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                    <h4
                        className={cn(
                            "text-sm font-medium",
                            isUnread && "font-semibold"
                        )}
                    >
                        {notification.title}
                    </h4>
                    {isUnread && (
                        <div className="bg-primary mt-1 size-2 shrink-0 rounded-full" />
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
