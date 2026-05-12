"use client";

import { useAcknowledgeAnnouncement } from "@/hooks/announcements/useAcknowledgeAnnouncement";
import { useUnreadAnnouncements } from "@/hooks/announcements/useUnreadAnnouncements";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import { sanitizeRichHtml } from "@/lib/sanitize-rich-html";
import {
    getAnnouncementsDismissalSnapshot,
    markAnnouncementsDismissed,
    useAnnouncementsModalStore,
} from "@/stores/useAnnouncementsModalStore";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";

export function AnnouncementAckModal() {
    const { data: session } = useSession();
    const userId = session?.user.id ?? "";
    const { data: user } = useUser(userId, !!userId);
    const appAccessMap = mapAppAccesses(user?.appAccesses);
    const hasAccess =
        session?.user.type === USER_TYPES.ADMIN ||
        !!appAccessMap[APPS.ANNOUNCEMENTS];

    const { data: items = [] } = useUnreadAnnouncements({ enabled: hasAccess });
    const { mutateAsync, isPending } = useAcknowledgeAnnouncement();
    const [currentIndex, setCurrentIndex] = useState(0);
    const isForcedOpen = useAnnouncementsModalStore((s) => s.isForcedOpen);

    const [snapshot, setSnapshot] = useState<string[] | null | undefined>(
        undefined
    );

    useEffect(() => {
        if (currentIndex >= items.length) {
            setCurrentIndex(0);
        }
    }, [items.length, currentIndex]);

    useEffect(() => {
        if (!userId) {
            setSnapshot(null);
            return;
        }

        setSnapshot(getAnnouncementsDismissalSnapshot(userId));
    }, [userId, isForcedOpen]);

    const hasNewIds = items.some((i) => !snapshot?.includes(i.id));
    const shouldShow =
        snapshot !== undefined &&
        items.length > 0 &&
        (isForcedOpen || !snapshot || hasNewIds);

    const current = items[currentIndex];

    if (!current) {
        return null;
    }

    async function handleAcknowledge() {
        const targetId = current.id;
        const toast = new ToastNotification("ack-modal");

        try {
            await mutateAsync(targetId);

            if (currentIndex + 1 < items.length) {
                setCurrentIndex((prev) => prev + 1);
            }

            toast.success("Acknowledged");
        } catch (error) {
            toast.error("Failed to acknowledge", {
                description: getErrorMessage(error),
            });
        }
    }

    function handleOpenChange(open: boolean) {
        if (open) {
            return;
        }

        if (userId) {
            const ids = items.map((i) => i.id);
            markAnnouncementsDismissed(userId, ids);
            setSnapshot(ids);
        }

        useAnnouncementsModalStore.getState().close();
    }

    const sanitized = sanitizeRichHtml(current.content);
    const footerCopy =
        "Acknowledge now or dismiss this dialog and use the bell icon later.";

    return (
        <Dialog open={shouldShow} onOpenChange={handleOpenChange}>
            <DialogContent className="bg-card/95 max-h-[90vh] sm:max-w-3xl">
                <DialogHeader>
                    <p className="text-muted-foreground text-xs uppercase tracking-wide">
                        New announcement
                        {items.length > 1
                            ? ` · ${currentIndex + 1} of ${items.length}`
                            : ""}
                    </p>
                    <DialogTitle className="text-2xl">
                        {current.title}
                    </DialogTitle>
                    <p className="text-muted-foreground text-sm">
                        From {current.createdBy.name ?? "Unknown"} ·{" "}
                        {formatDate(current.createdAt, true)}
                    </p>
                </DialogHeader>

                <div className="max-h-[55vh] overflow-y-auto rounded-lg border p-4">
                    <div
                        className="tiptap max-w-none"
                        dangerouslySetInnerHTML={{ __html: sanitized }}
                    />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                    <p className="text-muted-foreground text-xs">
                        {footerCopy}
                    </p>
                    <Button onClick={handleAcknowledge} disabled={isPending}>
                        <Check className="mr-2 h-4 w-4" />
                        {isPending ? "Acknowledging..." : "Acknowledge"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
