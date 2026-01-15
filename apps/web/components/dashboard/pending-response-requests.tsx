"use client";

import { usePendingResponseRequests } from "@/hooks/task-submissions/usePendingResponseRequests";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@gloo-work-portal/ui/components/card";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { AlertCircle, CheckCircle2, MessageSquare, User } from "lucide-react";
import Link from "next/link";

type PendingResponseRequestsProps = {
    userId: string;
};

export function PendingResponseRequests({
    userId,
}: PendingResponseRequestsProps) {
    const { data, isLoading } = usePendingResponseRequests({ userId });

    if (isLoading) {
        return (
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <MessageSquare className="size-5" />
                        Response Requests
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-muted-foreground animate-pulse">
                        Loading...
                    </div>
                </CardContent>
            </Card>
        );
    }

    const requests = data ?? [];

    return (
        <Card>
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
                    <div className="text-muted-foreground flex flex-col items-center justify-center py-6 text-center text-sm">
                        <CheckCircle2 className="text-muted-foreground mb-2 size-8" />
                        <p>No pending response requests</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {requests.slice(0, 5).map((request) => (
                            <div
                                key={request.id}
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
                            </div>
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
