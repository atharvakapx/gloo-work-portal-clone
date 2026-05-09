"use client";

import type { AnnouncementAcknowledger } from "@gloo-work-portal/api-types";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { formatDate } from "@gloo-work-portal/utils/date";
import { Check, Clock } from "lucide-react";

type AcknowledgementTrackerProps = {
    acked: AnnouncementAcknowledger[];
    pending: AnnouncementAcknowledger[];
    totalActive: number;
};

export function AcknowledgementTracker({
    acked,
    pending,
    totalActive,
}: AcknowledgementTrackerProps) {
    return (
        <div className="space-y-4">
            <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-semibold">Acknowledgements</h2>
                <p className="text-muted-foreground text-sm">
                    {acked.length} of {totalActive} acknowledged
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Column
                    title="Acknowledged"
                    icon={<Check className="h-4 w-4 text-green-600" />}
                    accent="border-green-500/40"
                    rows={acked}
                    emptyMessage="No one has acknowledged yet."
                />
                <Column
                    title="Pending"
                    icon={<Clock className="h-4 w-4 text-amber-500" />}
                    accent="border-amber-500/40"
                    rows={pending}
                    emptyMessage="Everyone has acknowledged."
                />
            </div>
        </div>
    );
}

function Column({
    title,
    icon,
    accent,
    rows,
    emptyMessage,
}: {
    title: string;
    icon: React.ReactNode;
    accent: string;
    rows: AnnouncementAcknowledger[];
    emptyMessage: string;
}) {
    return (
        <div className={`bg-card rounded-lg border ${accent}`}>
            <div className="flex items-center justify-between border-b p-4">
                <div className="flex items-center gap-2 font-medium">
                    {icon}
                    {title}
                </div>
                <Badge variant="secondary">{rows.length}</Badge>
            </div>
            <div className="divide-y">
                {rows.length === 0 ? (
                    <p className="text-muted-foreground p-4 text-sm italic">
                        {emptyMessage}
                    </p>
                ) : (
                    rows.map(({ user, ackedAt }) => (
                        <div
                            key={user.id}
                            className="flex items-center justify-between px-4 py-3"
                        >
                            <div className="min-w-0">
                                <p className="truncate font-medium">
                                    {user.name ?? user.email}
                                </p>
                                <p className="text-muted-foreground truncate text-xs">
                                    {user.email}
                                </p>
                            </div>
                            {ackedAt && (
                                <span className="text-muted-foreground text-xs">
                                    {formatDate(ackedAt, true)}
                                </span>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
