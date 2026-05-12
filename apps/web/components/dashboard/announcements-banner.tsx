"use client";

import { useUnreadAnnouncements } from "@/hooks/announcements/useUnreadAnnouncements";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import { useAnnouncementsModalStore } from "@/stores/useAnnouncementsModalStore";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconSpeakerphone } from "@tabler/icons-react";

export function AnnouncementsBanner() {
    const { data: session } = useSession();
    const userId = session?.user?.id ?? "";
    const { data: user } = useUser(userId, !!userId);

    const hasAccess =
        session?.user?.type === USER_TYPES.ADMIN ||
        !!mapAppAccesses(user?.appAccesses)[APPS.ANNOUNCEMENTS];

    const { data: items = [] } = useUnreadAnnouncements({ enabled: hasAccess });

    const unreadCount = items.length;

    if (!hasAccess || unreadCount === 0) {
        return null;
    }

    function handleReviewNow() {
        useAnnouncementsModalStore.getState().forceOpen(session?.user?.id);
    }

    const itemNoun = unreadCount === 1 ? "announcement" : "announcements";

    return (
        <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
        >
            <div className="flex items-start gap-3">
                <IconSpeakerphone
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                    <h3 className="text-sm font-semibold leading-none">
                        Unacknowledged announcements
                    </h3>
                    <p className="text-sm">
                        You have {unreadCount} unacknowledged {itemNoun}.
                    </p>
                </div>
            </div>
            <Button size="sm" onClick={handleReviewNow}>
                Review now
            </Button>
        </div>
    );
}
