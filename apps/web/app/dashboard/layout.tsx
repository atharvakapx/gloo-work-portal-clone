import { AnnouncementAckModal } from "@/components/announcements/announcement-ack-modal";
import { AppSidebar } from "@/components/dashboard/layout/app-sidebar";
import {
    SidebarInset,
    SidebarProvider,
} from "@gloo-work-portal/ui/components/sidebar";
import type React from "react";

export default function DashLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <SidebarProvider
            style={
                {
                    "--sidebar-width": "calc(var(--spacing) * 72)",
                    "--header-height": "calc(var(--spacing) * 12)",
                } as React.CSSProperties
            }
        >
            <AppSidebar variant="inset" />
            <SidebarInset>
                <div className="flex h-[calc(100dvh-90px)] min-w-0 flex-col overflow-y-auto">
                    <div className="flex-1 pb-8">{children}</div>
                </div>
            </SidebarInset>
            <AnnouncementAckModal />
        </SidebarProvider>
    );
}
