"use client";

import { ConnectGoogleCalendar } from "@/components/time-manager/connect-google-calendar";
import { ResponseRequestBadge } from "@/components/time-manager/response-request-badge";
import { TaskQueueList } from "@/components/time-manager/task-queue-list";
import { TimeManagerCalendar } from "@/components/time-manager/time-manager-calendar";
import { TimeManagerViewToggle } from "@/components/time-manager/time-manager-view-toggle";
import { useSession } from "@/lib/auth";
import { parseAsStringEnum, useQueryState } from "nuqs";

type ViewType = "calendar" | "queue";

export default function TimeManagerPage() {
    const { data: session } = useSession();
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["calendar", "queue"]).withDefault(
            "calendar"
        )
    );

    if (!session?.user) {
        return null;
    }

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Time Manager</h1>

                    <div className="flex items-center gap-4">
                        <ResponseRequestBadge />
                        <ConnectGoogleCalendar />
                    </div>
                </div>

                {/* View Toggle */}
                <div className="flex w-full items-center justify-between gap-4 px-8 pb-6">
                    <TimeManagerViewToggle view={view} onViewChange={setView} />
                </div>
            </div>

            <div className="p-8">
                {view === "calendar" ? (
                    <TimeManagerCalendar userId={session?.user.id} />
                ) : (
                    <TaskQueueList />
                )}
            </div>
        </>
    );
}
