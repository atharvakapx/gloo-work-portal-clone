"use client";

import { useUnreadAnnouncements } from "@/hooks/announcements/useUnreadAnnouncements";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { IconSpeakerphone } from "@tabler/icons-react";
import { useState } from "react";
import { AnnouncementsList } from "./announcements-list";

export function AnnouncementsBell() {
    const [isOpen, setIsOpen] = useState(false);
    const { data: session } = useSession();
    const userId = session?.user.id ?? "";
    const { data: user } = useUser(userId, !!userId);

    const hasAccess =
        session?.user.type === USER_TYPES.ADMIN ||
        !!mapAppAccesses(user?.appAccesses)[APPS.ANNOUNCEMENTS];

    const { data: items = [], isLoading } = useUnreadAnnouncements({
        enabled: hasAccess,
    });

    const unreadCount = items.length;

    if (!hasAccess) return null;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <IconSpeakerphone className="size-5" />
                    {unreadCount > 0 && (
                        <span className="bg-primary text-primary-foreground absolute right-1 top-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                    <span className="sr-only">Announcements</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="end">
                <div className="flex items-center justify-between p-4">
                    <h3 className="font-semibold">Announcements</h3>
                </div>

                <Separator />

                {isLoading ? (
                    <div className="flex h-[420px] items-center justify-center">
                        <PageLoading />
                    </div>
                ) : (
                    <AnnouncementsList
                        items={items}
                        onClose={() => setIsOpen(false)}
                    />
                )}
            </PopoverContent>
        </Popover>
    );
}
