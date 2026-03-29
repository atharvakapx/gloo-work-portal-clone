"use client";

import { ColorLegend } from "@/components/time-manager/color-legend";
import { ConnectGoogleCalendar } from "@/components/time-manager/connect-google-calendar";
import { ResponseRequestBadge } from "@/components/time-manager/response-request-badge";
import { TaskQueueList } from "@/components/time-manager/task-queue-list";
import { TimeManagerCalendar } from "@/components/time-manager/time-manager-calendar";
import { TimeManagerViewToggle } from "@/components/time-manager/time-manager-view-toggle";
import { useSession } from "@/lib/auth";
import { Clock } from "lucide-react";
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
            {/* Header Section */}
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="px-8 py-6">
                    {/* Title Row */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="bg-primary/10 flex size-12 items-center justify-center rounded-xl">
                                <Clock size={24} className="text-primary" />
                            </div>
                            <div>
                                <h1 className="text-foreground text-2xl font-bold tracking-tight">
                                    Time Manager
                                </h1>
                                <p className="text-muted-foreground text-sm">
                                    Schedule and track your work time
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <ResponseRequestBadge />
                            {/* <ConnectGoogleCalendar /> */}
                        </div>
                    </div>

                    {/* Controls Row */}
                    <div className="mt-6 flex items-center justify-between">
                        <TimeManagerViewToggle
                            view={view}
                            onViewChange={setView}
                        />

                        {view === "calendar" && (
                            <div className="relative">
                                <ColorLegend />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Content Section */}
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
