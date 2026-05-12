"use client";

import type { Announcement } from "@gloo-work-portal/api-types";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AnnouncementsItem } from "./announcements-item";

type AnnouncementsListProps = {
    items: Announcement[];
    onClose: () => void;
};

export function AnnouncementsList({ items, onClose }: AnnouncementsListProps) {
    const [expandedId, setExpandedId] = useState<string | null>(
        items[0]?.id ?? null
    );

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center px-4 py-10">
                <CheckCircle2 className="text-muted-foreground size-10" />
                <p className="text-muted-foreground mt-3 text-sm">
                    You&apos;re all caught up
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="max-h-[420px] overflow-y-auto">
                {items.map((item) => (
                    <AnnouncementsItem
                        key={item.id}
                        item={item}
                        isExpanded={expandedId === item.id}
                        onToggle={() =>
                            setExpandedId((prev) =>
                                prev === item.id ? null : item.id
                            )
                        }
                    />
                ))}
            </div>
            <div className="border-t px-4 py-2.5">
                <Link
                    href="/dashboard/announcements"
                    onClick={onClose}
                    className="text-muted-foreground hover:text-foreground text-sm"
                >
                    View all announcements →
                </Link>
            </div>
        </>
    );
}
