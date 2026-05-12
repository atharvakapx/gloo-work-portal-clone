"use client";

import { useAcknowledgeAnnouncement } from "@/hooks/announcements/useAcknowledgeAnnouncement";
import { sanitizeRichHtml } from "@/lib/sanitize-rich-html";
import type { Announcement } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatDate } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

type AnnouncementsItemProps = {
    item: Announcement;
    isExpanded: boolean;
    onToggle: () => void;
};

const PREVIEW_LIMIT = 120;

function buildPreview(content: string): string {
    const stripped = content.replace(/<[^>]+>/g, "").trim();
    if (stripped.length <= PREVIEW_LIMIT) return stripped;
    return `${stripped.slice(0, PREVIEW_LIMIT)}…`;
}

export function AnnouncementsItem({
    item,
    isExpanded,
    onToggle,
}: AnnouncementsItemProps) {
    const { mutateAsync, isPending } = useAcknowledgeAnnouncement();
    const preview = buildPreview(item.content);
    const sanitized = sanitizeRichHtml(item.content);

    async function handleAcknowledge() {
        const toast = new ToastNotification("ann-item-ack");

        try {
            await mutateAsync(item.id);
            toast.success("Acknowledged");
        } catch (error) {
            toast.error("Failed to acknowledge", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <div className="border-b last:border-b-0">
            <button
                type="button"
                onClick={onToggle}
                className="hover:bg-accent/50 flex w-full items-start gap-3 px-4 py-3 text-left"
            >
                <div className="min-w-0 flex-1">
                    <h4 className="line-clamp-1 font-medium">{item.title}</h4>
                    {!isExpanded && (
                        <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                            {preview}
                        </p>
                    )}
                    <p className="text-muted-foreground mt-1 text-xs">
                        {item.createdBy.name ?? "Unknown"} ·{" "}
                        {formatDate(item.createdAt, true)}
                    </p>
                </div>
                <div className="text-muted-foreground mt-1 shrink-0">
                    {isExpanded ? (
                        <ChevronUp className="size-4" />
                    ) : (
                        <ChevronDown className="size-4" />
                    )}
                </div>
            </button>
            {isExpanded && (
                <div className="flex flex-col gap-3 px-4 pb-4">
                    <div
                        className="tiptap max-w-none text-sm"
                        dangerouslySetInnerHTML={{ __html: sanitized }}
                    />
                    <div className="flex justify-end">
                        <Button
                            size="sm"
                            onClick={handleAcknowledge}
                            disabled={isPending}
                        >
                            <Check className="mr-2 h-4 w-4" />
                            {isPending ? "Acknowledging..." : "Acknowledge"}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
