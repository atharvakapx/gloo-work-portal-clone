"use client";

import { ColorLegend } from "@/components/time-manager/color-legend";
import { ConnectGoogleCalendar } from "@/components/time-manager/connect-google-calendar";
import { ResponseRequestBadge } from "@/components/time-manager/response-request-badge";
import { TaskQueueList } from "@/components/time-manager/task-queue-list";
import { TimeManagerCalendar } from "@/components/time-manager/time-manager-calendar";
import { TimeManagerViewToggle } from "@/components/time-manager/time-manager-view-toggle";
import { ViewAsUserSelector } from "@/components/time-manager/view-as-user-selector";
import { useTimeManagerAdminUsers } from "@/hooks/users/useTimeManagerAdminUsers";
import { useSession } from "@/lib/auth";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { Clock } from "lucide-react";
import { parseAsString, parseAsStringEnum, useQueryState } from "nuqs";
import { useEffect, useMemo } from "react";

type ViewType = "calendar" | "queue";

export default function TimeManagerPage() {
    const { data: session } = useSession();
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["calendar", "queue"]).withDefault(
            "calendar"
        )
    );
    const [viewAs, setViewAs] = useQueryState(
        "viewAs",
        parseAsString.withDefault("")
    );

    const { data: adminUsers, isLoading: isLoadingAdminUsers } =
        useTimeManagerAdminUsers(session?.user?.id);

    const targetUserId = useMemo(() => {
        if (!session?.user) return "";
        if (!viewAs || viewAs === session.user.id) return session.user.id;
        if (!adminUsers) return "";
        return adminUsers.some((u) => u.id === viewAs)
            ? viewAs
            : session.user.id;
    }, [adminUsers, viewAs, session?.user]);

    const targetUser = useMemo(
        () => adminUsers?.find((u) => u.id === targetUserId),
        [adminUsers, targetUserId]
    );
    const isImpersonating =
        !!session?.user && !!targetUserId && targetUserId !== session.user.id;

    useEffect(() => {
        if (!viewAs || !adminUsers || !session?.user) return;
        if (viewAs === session.user.id) return;
        if (!adminUsers.some((u) => u.id === viewAs)) {
            new ToastNotification("view-as-reset").info(
                "The user you were viewing is no longer available — switched back to your own calendar."
            );
            setViewAs(null);
        }
    }, [adminUsers, viewAs, session?.user, setViewAs]);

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
                            <ConnectGoogleCalendar />
                        </div>
                    </div>

                    {/* Controls Row */}
                    <div className="mt-6 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <TimeManagerViewToggle
                                view={view}
                                onViewChange={setView}
                            />
                            <ViewAsUserSelector
                                sessionUserId={session.user.id}
                                sessionUserName={session.user.name}
                                users={adminUsers}
                                isLoading={isLoadingAdminUsers}
                                value={targetUserId}
                                onChange={(next) =>
                                    setViewAs(
                                        next === session.user.id ? null : next
                                    )
                                }
                            />
                        </div>

                        {view === "calendar" && (
                            <div className="relative">
                                <ColorLegend />
                            </div>
                        )}
                    </div>

                    {isImpersonating && targetUser && (
                        <div className="border-primary/40 bg-primary/5 text-primary mt-4 flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                            <span className="font-medium">
                                Viewing {targetUser.name}&apos;s calendar
                            </span>
                            <span className="text-muted-foreground">
                                — entries you create here will be assigned to
                                this user.
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Content Section */}
            <div className="p-8">
                {view === "calendar" ? (
                    <TimeManagerCalendar userId={targetUserId} />
                ) : (
                    <TaskQueueList userId={targetUserId} />
                )}
            </div>
        </>
    );
}
