"use client";

import { AcknowledgementTracker } from "@/components/announcements/acknowledgement-tracker";
import { AnnouncementDetail } from "@/components/announcements/announcement-detail";
import { useAnnouncementById } from "@/hooks/announcements/useAnnouncementById";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { IconArrowLeft } from "@tabler/icons-react";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function AnnouncementDetailPage() {
    const params = useParams<{ announcementId: string }>();
    const announcementId = params?.announcementId ?? "";
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id ?? "");
    const {
        data: announcement,
        isLoading,
        isError,
    } = useAnnouncementById(announcementId);

    const appAccessMap = mapAppAccesses(user?.appAccesses);
    const canEdit =
        session?.user.type === USER_TYPES.ADMIN ||
        appAccessMap[APPS.ANNOUNCEMENTS] === APP_ACCESS_TYPES.ADMIN;

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/announcements">
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    {canEdit && announcement && (
                        <Button variant="outline" asChild>
                            <Link
                                href={`/dashboard/announcements/${announcement.id}/edit`}
                            >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                            </Link>
                        </Button>
                    )}
                </div>
            </div>

            <div className="space-y-8 p-8">
                {isLoading || !session ? (
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-2/3" />
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-72 w-full" />
                    </div>
                ) : isError ? (
                    <PageError />
                ) : !announcement ? (
                    <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center">
                        Announcement not found or has been deleted.
                    </div>
                ) : (
                    <>
                        <AnnouncementDetail
                            announcement={announcement}
                            currentUserId={session.user.id}
                        />

                        {announcement.acknowledgements && (
                            <AcknowledgementTracker
                                acked={announcement.acknowledgements.acked}
                                pending={announcement.acknowledgements.pending}
                                totalActive={
                                    announcement.acknowledgements.totalActive
                                }
                            />
                        )}
                    </>
                )}
            </div>
        </>
    );
}
