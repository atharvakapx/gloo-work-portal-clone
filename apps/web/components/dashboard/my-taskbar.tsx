"use client";

import type { DashboardSummary } from "@gloo-work-portal/api-types";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { Loader2 } from "lucide-react";
import Link from "next/link";

const STATUS_CONFIG = [
    { key: "new" as const, label: "New", color: "bg-blue-500" },
    {
        key: "inProgress" as const,
        label: "In Progress",
        color: "bg-yellow-500",
    },
    { key: "forReview" as const, label: "For Review", color: "bg-purple-500" },
    {
        key: "forRevision" as const,
        label: "For Revision",
        color: "bg-orange-500",
    },
    { key: "onHold" as const, label: "On Hold", color: "bg-gray-500" },
    { key: "delayed" as const, label: "Delayed", color: "bg-red-500" },
];

type MyTaskbarProps = {
    data: DashboardSummary | undefined;
    isLoading: boolean;
};

export function MyTaskbar({ data, isLoading }: MyTaskbarProps) {
    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg">My Taskbar</CardTitle>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex items-center justify-center py-4">
                        <Loader2 className="text-muted-foreground size-5 animate-spin" />
                    </div>
                ) : (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {STATUS_CONFIG.map((status) => (
                            <Link
                                key={status.key}
                                href="/dashboard/time-manager?view=tasks"
                                className="bg-muted/50 hover:bg-muted flex shrink-0 items-center gap-2 rounded-full px-4 py-2 transition-colors"
                            >
                                <span
                                    className={`size-2 shrink-0 rounded-full ${status.color}`}
                                />
                                <span className="text-sm font-medium">
                                    {status.label}
                                </span>
                                <span className="bg-background text-foreground rounded-full px-2 py-0.5 text-xs font-bold">
                                    {data?.taskCounts[status.key] ?? 0}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
