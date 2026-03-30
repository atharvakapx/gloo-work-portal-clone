"use client";

import type { TaskLog } from "@gloo-work-portal/api-types";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { ArrowRight, History, Sparkles } from "lucide-react";

const SCROLL_AREA =
    "max-h-60 overflow-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

type StatusTimelineProps = {
    logs: TaskLog[];
    isLoading: boolean;
};

export function StatusTimeline({ logs, isLoading }: StatusTimelineProps) {
    return (
        <div className="border-border/50 bg-card/50 space-y-5 rounded-2xl border p-6 shadow-lg backdrop-blur-sm">
            <div className="flex items-center justify-between">
                <h3 className="text-foreground text-lg font-semibold">
                    Status Timeline
                </h3>
            </div>

            <div className={`relative space-y-5 ${SCROLL_AREA}`}>
                {isLoading ? (
                    <TimelineSkeleton />
                ) : logs.length ? (
                    <TimelineList logs={logs} />
                ) : (
                    <EmptyTimelineState />
                )}
            </div>
        </div>
    );
}

function TimelineSkeleton() {
    return (
        <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
                <div key={`status-skeleton-${index}`} className="flex gap-4">
                    <Skeleton className="h-5 w-5 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function TimelineList({ logs }: { logs: TaskLog[] }) {
    return (
        <div className="space-y-6">
            {logs.map((log, index) => (
                <div key={log.id} className="flex gap-4">
                    <div className="relative flex flex-col items-center">
                        <div className="bg-primary/80 flex size-4 items-center justify-center rounded-full shadow-lg">
                            <History className="text-primary-foreground size-2.5" />
                        </div>
                        {index !== logs.length - 1 && (
                            <div className="bg-border absolute left-1/2 top-4 h-full w-px translate-x-[-50%]" />
                        )}
                    </div>
                    <div className="border-border/60 bg-card/60 flex-1 rounded-2xl border p-4 backdrop-blur">
                        <div className="text-foreground flex flex-wrap items-center gap-2 text-sm font-medium">
                            <span>{Capitalize(log.statusFrom)}</span>
                            <ArrowRight className="text-muted-foreground size-4" />
                            <span className="text-primary">
                                {Capitalize(log.statusTo)}
                            </span>
                        </div>
                        <p className="text-muted-foreground text-xs">
                            {log.changedBy.name} &middot;{" "}
                            {formatTimeAgo(log.createdAt)}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

function EmptyTimelineState() {
    return (
        <div className="border-border text-muted-foreground flex flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center">
            <Sparkles className="size-6" />
            <p className="text-sm">
                No status changes yet. Once the task moves through stages, the
                timeline lives here.
            </p>
        </div>
    );
}
