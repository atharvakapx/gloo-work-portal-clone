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
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 flex-col gap-4 border-b p-8">
                <div className="flex items-center justify-between">
                    <h1 className="text-4xl font-semibold">Time Manager</h1>

                    <div className="flex items-center gap-4">
                        <ResponseRequestBadge />
                        <ConnectGoogleCalendar />
                    </div>
                </div>

                <div className="flex items-center justify-between">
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
