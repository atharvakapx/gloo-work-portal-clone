"use client";

import { useAcknowledgeAnnouncement } from "@/hooks/announcements/useAcknowledgeAnnouncement";
import { sanitizeRichHtml } from "@/lib/sanitize-rich-html";
import type { AnnouncementWithAcknowledgements } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Check } from "lucide-react";

type AnnouncementDetailProps = {
    announcement: AnnouncementWithAcknowledgements;
    currentUserId: string;
};

export function AnnouncementDetail({
    announcement,
    currentUserId,
}: AnnouncementDetailProps) {
    const { mutateAsync, isPending } = useAcknowledgeAnnouncement();
    const isCreator = announcement.createdBy.id === currentUserId;
    const isAcked = announcement.myAckStatus === "acked";

    async function handleAcknowledge() {
        const toast = new ToastNotification("ack-announcement");

        try {
            toast.loading("Acknowledging...");
            await mutateAsync(announcement.id);
            toast.success("Acknowledged!");
        } catch (error) {
            toast.error("Failed to acknowledge", {
                description: getErrorMessage(error),
            });
        }
    }

    const sanitized = sanitizeRichHtml(announcement.content);

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-semibold tracking-tight">
                        {announcement.title}
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Posted by{" "}
                        {announcement.createdBy.name ?? "Unknown user"} ·{" "}
                        {formatDate(announcement.createdAt, true)}
                    </p>
                </div>

                {isCreator ? (
                    <Badge variant="outline">You created this</Badge>
                ) : isAcked ? (
                    <Badge className="bg-green-500/15 text-green-600 hover:bg-green-500/15 dark:text-green-400">
                        <Check className="mr-1 h-3 w-3" />
                        Acknowledged
                    </Badge>
                ) : (
                    <Badge
                        variant="outline"
                        className="border-amber-400 text-amber-600 dark:text-amber-300"
                    >
                        Unread
                    </Badge>
                )}
            </div>

            <div className="rounded-lg border p-6">
                <div
                    className="tiptap prose prose-sm dark:prose-invert min-h-[100px] max-w-none [&_li]:mb-1 [&_ol]:ml-4 [&_ol]:list-decimal [&_p]:mb-2 [&_ul]:ml-4 [&_ul]:list-disc"
                    dangerouslySetInnerHTML={{ __html: sanitized }}
                />
            </div>

            {!isCreator && !isAcked && (
                <div className="flex justify-end">
                    <Button onClick={handleAcknowledge} disabled={isPending}>
                        <Check className="mr-2 h-4 w-4" />
                        {isPending ? "Acknowledging..." : "Acknowledge"}
                    </Button>
                </div>
            )}
        </div>
    );
}
