"use client";

import { DeleteAnnouncementDialog } from "@/components/announcements/delete-announcement-dialog";
import { useAnnouncements } from "@/hooks/announcements/useAnnouncements";
import { useInfiniteScrollTrigger } from "@/hooks/general/useInfiniteScrollTrigger";
import { useSession } from "@/lib/auth";
import type { AnnouncementListItem } from "@gloo-work-portal/api-types";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import type { Search } from "@gloo-work-portal/types/api";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Check, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type AnnouncementListProps = {
    search?: Search;
};

export function AnnouncementList({ search }: AnnouncementListProps) {
    const { data: session } = useSession();
    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
        useAnnouncements({ search });
    const [deleteTarget, setDeleteTarget] =
        useState<AnnouncementListItem | null>(null);

    const { ref } = useInfiniteScrollTrigger({ fetchNextPage });

    const currentUserId = session?.user.id;
    const isSuperAdmin = session?.user.type === USER_TYPES.ADMIN;

    const allAnnouncements =
        data?.pages
            ?.flatMap((page) => page.items)
            ?.reduce((unique, announcement) => {
                if (!unique.find((a) => a.id === announcement.id)) {
                    unique.push(announcement);
                }
                return unique;
            }, [] as AnnouncementListItem[]) ?? [];

    if (isLoading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    if (allAnnouncements.length === 0) {
        return (
            <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center">
                {search?.value
                    ? "No announcements match your search."
                    : "No announcements yet."}
            </div>
        );
    }

    return (
        <>
            <div className="space-y-3">
                {allAnnouncements.map((announcement) => (
                    <AnnouncementRow
                        key={announcement.id}
                        announcement={announcement}
                        isSuperAdmin={isSuperAdmin}
                        onDelete={setDeleteTarget}
                        currentUserId={currentUserId}
                    />
                ))}
            </div>

            {hasNextPage && (
                <div className="flex justify-center py-4">
                    <button
                        ref={ref}
                        onClick={() => fetchNextPage()}
                        disabled={!hasNextPage || isFetchingNextPage}
                        className="text-muted-foreground px-4 py-2 text-sm disabled:opacity-50"
                    >
                        {isFetchingNextPage ? "Loading more..." : "Load More"}
                    </button>
                </div>
            )}

            {deleteTarget && (
                <DeleteAnnouncementDialog
                    open={!!deleteTarget}
                    onClose={() => setDeleteTarget(null)}
                    announcementId={deleteTarget.id}
                    announcementTitle={deleteTarget.title}
                />
            )}
        </>
    );
}

function AnnouncementRow({
    announcement,
    isSuperAdmin,
    onDelete,
    currentUserId,
}: {
    announcement: AnnouncementListItem;
    isSuperAdmin: boolean;
    onDelete: (a: AnnouncementListItem) => void;
    currentUserId: string | undefined;
}) {
    const isCreator = announcement.createdBy.id === currentUserId;
    const isAcked = announcement.myAckStatus === "acked";
    const canManage = isSuperAdmin || isCreator;

    return (
        <div className="bg-card flex items-center gap-3 rounded-lg border px-4 py-3">
            <div className="min-w-0 flex-1">
                <Link
                    href={`/dashboard/announcements/${announcement.id}`}
                    className="block"
                >
                    <div className="truncate font-medium">
                        {announcement.title}
                    </div>
                    <div className="text-muted-foreground text-sm">
                        {announcement.createdBy.name ?? "Unknown"} ·{" "}
                        {formatDate(announcement.createdAt)}
                    </div>
                </Link>
            </div>

            {isCreator ? (
                <Badge variant="outline">You</Badge>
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

            {canManage && (
                <>
                    <Button variant="ghost" size="icon" asChild>
                        <Link
                            href={`/dashboard/announcements/${announcement.id}/edit`}
                        >
                            <Pencil className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(announcement)}
                    >
                        <Trash2 className="text-destructive h-4 w-4" />
                    </Button>
                </>
            )}
        </div>
    );
}
