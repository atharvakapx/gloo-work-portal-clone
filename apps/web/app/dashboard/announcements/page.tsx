"use client";

import { AnnouncementList } from "@/components/announcements/announcement-list";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import {
    APP_ACCESS_TYPES,
    APPS,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { Search } from "@gloo-work-portal/types/api";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Plus, Search as SearchIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function AnnouncementsPage() {
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id ?? "");

    const [searchInput, setSearchInput] = useState("");
    const debouncedSearchInput = useDebounce(searchInput, 250);

    const search: Search | undefined = useMemo(() => {
        if (!debouncedSearchInput) return undefined;
        return {
            by: "title",
            value: debouncedSearchInput,
        };
    }, [debouncedSearchInput]);

    const appAccessMap = mapAppAccesses(user?.appAccesses);
    const isAdmin =
        session?.user.type === USER_TYPES.ADMIN ||
        appAccessMap[APPS.ANNOUNCEMENTS] === APP_ACCESS_TYPES.ADMIN;

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between p-8 pb-6">
                    <h1 className="text-4xl font-semibold">Announcements</h1>

                    <div className="flex items-center gap-4">
                        <div className="flex w-full max-w-80 items-center gap-2">
                            <SearchIcon size={20} className="translate-x-10" />
                            <Input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full pl-10"
                                placeholder="Search by title"
                            />
                        </div>
                        {isAdmin && (
                            <Button asChild>
                                <Link href="/dashboard/announcements/create">
                                    <Plus className="mr-2 h-4 w-4" />
                                    New Announcement
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-8">
                <AnnouncementList search={search} />
            </div>
        </>
    );
}
