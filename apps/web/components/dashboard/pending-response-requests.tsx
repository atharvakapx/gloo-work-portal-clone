"use client";

import { usePendingResponseRequests } from "@/hooks/task-submissions/usePendingResponseRequests";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";
import type { PendingResponseRequest } from "@gloo-work-portal/api-types";
import { AlertCircle, MessageSquare, User } from "lucide-react";
import Link from "next/link";

function getRequestLink(request: PendingResponseRequest) {
    if (request.source === "task") {
        return `/dashboard/projects/${request.task.projectId}/tasks/${request.taskId}`;
    }
    return `/dashboard/projects/${request.project.id}`;
}

type PendingResponseRequestsProps = {
    userId: string;
};

export function PendingResponseRequests({
    userId,
}: PendingResponseRequestsProps) {
    const { data, isLoading } = usePendingResponseRequests({ userId });

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <MessageSquare className="size-5" />
                        Response Requests
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading…
                    </div>
                </CardContent>
            </Card>
        );
    }

    const requests = data ?? [];

    return (
        <Card className="h-full">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <MessageSquare className="size-5" />
                    Response Requests
                    {requests.length > 0 && (
                        <span className="ml-auto rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-medium text-orange-500">
                            {requests.length} pending
                        </span>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {requests.length === 0 ? (
                    <DashboardEmptyState message="No pending response requests" />
                ) : (
                    <div className="flex flex-col gap-2">
                        {requests.slice(0, 5).map((request) => (
                            <Link
                                key={request.id}
                                href={getRequestLink(request)}
                                className="bg-muted/50 hover:bg-muted flex items-start justify-between gap-3 rounded-lg p-3 transition-colors"
                            >
                                <div className="flex flex-col gap-1">
                                    <span className="text-foreground line-clamp-1 text-sm font-medium">
                                        {request.description ||
                                            "Response requested"}
                                    </span>
                                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                        <User className="size-3" />
                                        <span>
                                            From: {request.submittedBy?.name}
                                        </span>
                                    </div>
                                    {request.responseDeadline && (
                                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                            <AlertCircle className="size-3" />
                                            <span>
                                                Due:{" "}
                                                {formatTimeAgo(
                                                    request.responseDeadline
                                                )}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </Link>
                        ))}
                        {requests.length > 5 && (
                            <Link
                                href="/dashboard/time-manager?view=queue"
                                className="text-primary mt-2 text-center text-sm hover:underline"
                            >
                                View all {requests.length} requests
                            </Link>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
