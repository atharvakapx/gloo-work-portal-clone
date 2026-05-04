"use client";

import {
    AnnouncementForm,
    type AnnouncementFormData,
} from "@/components/announcements/announcement-form";
import { useCreateAnnouncement } from "@/hooks/announcements/useCreateAnnouncement";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function CreateAnnouncementPage() {
    const router = useRouter();
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id ?? "");
    const { mutateAsync, isPending } = useCreateAnnouncement();

    const appAccessMap = mapAppAccesses(user?.appAccesses);
    const isAdmin =
        session?.user.type === USER_TYPES.ADMIN ||
        appAccessMap[APPS.ANNOUNCEMENTS] === APP_ACCESS_TYPES.ADMIN;

    useEffect(() => {
        if (user && !isAdmin) {
            router.replace("/dashboard/announcements");
        }
    }, [user, isAdmin, router]);

    if (!user || !isAdmin) {
        return null;
    }

    async function handleSubmit(data: AnnouncementFormData) {
        const toast = new ToastNotification("create-announcement");
        toast.loading("Creating announcement...");

        try {
            const response = await mutateAsync({
                title: data.title,
                content: data.content,
            });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Announcement created!");
            router.push(`/dashboard/announcements/${response.result.id}`);
        } catch (error) {
            toast.error("Failed to create announcement", {
                description: getErrorMessage(error),
            });
        }
    }

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/announcements">
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-4xl font-semibold">New Announcement</h1>
                </div>
            </div>

            <div className="p-8">
                <AnnouncementForm
                    mode="create"
                    onSubmit={handleSubmit}
                    isSubmitting={isPending}
                    submitLabel="Publish Announcement"
                />
            </div>
        </>
    );
}
