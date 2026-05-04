"use client";

import {
    AnnouncementForm,
    type AnnouncementFormData,
} from "@/components/announcements/announcement-form";
import { useAnnouncementById } from "@/hooks/announcements/useAnnouncementById";
import { useUpdateAnnouncement } from "@/hooks/announcements/useUpdateAnnouncement";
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
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

export default function EditAnnouncementPage() {
    const params = useParams<{ announcementId: string }>();
    const announcementId = params?.announcementId ?? "";
    const router = useRouter();
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id ?? "");
    const {
        data: announcement,
        isLoading,
        isError,
    } = useAnnouncementById(announcementId);
    const { mutateAsync, isPending } = useUpdateAnnouncement();

    const appAccessMap = mapAppAccesses(user?.appAccesses);
    const isAdmin =
        session?.user.type === USER_TYPES.ADMIN ||
        appAccessMap[APPS.ANNOUNCEMENTS] === APP_ACCESS_TYPES.ADMIN;

    useEffect(() => {
        if (user && !isAdmin) {
            router.replace(`/dashboard/announcements/${announcementId}`);
        }
    }, [user, isAdmin, router, announcementId]);

    if (!user || !isAdmin) {
        return null;
    }

    async function handleSubmit(data: AnnouncementFormData) {
        const toast = new ToastNotification("update-announcement");
        toast.loading("Saving announcement...");

        try {
            const response = await mutateAsync({
                id: announcementId,
                title: data.title,
                content: data.content,
                requireReAck: data.requireReAck ?? false,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Announcement updated!");
            router.push(`/dashboard/announcements/${announcementId}`);
        } catch (error) {
            toast.error("Failed to update announcement", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link
                            href={`/dashboard/announcements/${announcementId}`}
                        >
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-4xl font-semibold">
                        Edit Announcement
                    </h1>
                </div>
            </div>

            <div className="p-8">
                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-72 w-full" />
                    </div>
                ) : isError ? (
                    <PageError />
                ) : !announcement ? (
                    <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center">
                        Announcement not found or has been deleted.
                    </div>
                ) : (
                    <AnnouncementForm
                        mode="edit"
                        defaultValues={{
                            title: announcement.title,
                            content: announcement.content,
                            requireReAck: false,
                        }}
                        onSubmit={handleSubmit}
                        isSubmitting={isPending}
                        submitLabel="Save Changes"
                    />
                )}
            </div>
        </>
    );
}
