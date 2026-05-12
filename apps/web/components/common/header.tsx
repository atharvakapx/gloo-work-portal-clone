"use client";

import { useSession } from "@/lib/auth";
import { ThemeToggle } from "@gloo-work-portal/ui/components/theme-toggle";
import logoImg from "@gloo-work-portal/ui/icons/logo.svg";
import Image from "next/image";
import Link from "next/link";
import { AnnouncementsBell } from "./announcements/announcements-bell";
import { Notifications } from "./notifications/notifications";

export function Header() {
    const { data } = useSession();

    function getUrl() {
        return data?.user ? "/dashboard" : "/";
    }

    return (
        <header className="flex items-center justify-between px-4 py-2">
            <Link href={getUrl()} className="flex w-24 items-center gap-2">
                <Image src={logoImg} alt="Gloo Work Portal" />
            </Link>

            <div className="flex items-center gap-2">
                {data?.user && <AnnouncementsBell />}
                {data?.user && <Notifications />}
                <ThemeToggle />
            </div>
        </header>
    );
}
