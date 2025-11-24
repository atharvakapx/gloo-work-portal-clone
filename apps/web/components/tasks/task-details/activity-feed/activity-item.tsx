"use client";

import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import {
    Bell,
    CheckSquare,
    ChevronDown,
    ChevronUp,
    Clock,
    Flag,
    MessageSquare,
    UserPlus,
} from "lucide-react";
import { useState } from "react";
import type { Activity } from "./activity-types";

interface ActivityItemProps {
    activity: Activity;
}

export function ActivityItem({ activity }: ActivityItemProps) {
    const [showReplies, setShowReplies] = useState(true);
    const [replyText, setReplyText] = useState("");
    const [isReplying, setIsReplying] = useState(false);

    const getActivityIcon = () => {
        switch (activity.type) {
            case "note":
                return <MessageSquare size={16} className="text-blue-500" />;
            case "response_request":
                return <Bell size={16} className="text-orange-500" />;
            case "subtask":
                return <CheckSquare size={16} className="text-green-500" />;
            case "status_change":
                return <Flag size={16} className="text-purple-500" />;
            case "assignment":
                return <UserPlus size={16} className="text-indigo-500" />;
            default:
                return <Clock size={16} className="text-gray-500" />;
        }
    };

    const getActivityLabel = () => {
        switch (activity.type) {
            case "note":
                return "Note";
            case "response_request":
                return "Response Request";
            case "subtask":
                return "Subtask Created";
            case "status_change":
                return "Status Changed";
            case "assignment":
                return "Assignment";
            default:
                return "Update";
        }
    };

    const handleReply = () => {
        if (!replyText.trim()) return;
        // TODO: Implement reply functionality
        setReplyText("");
        setIsReplying(false);
    };

    return (
        <div className="bg-background border-border rounded-lg border p-4 shadow-sm">
            {/* Header */}
            <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-2">
                    <div className="bg-primary text-primary-foreground flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium">
                        {activity.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-foreground text-sm font-medium">
                                {activity.user.name}
                            </span>
                            <Badge
                                variant="outline"
                                className="flex items-center gap-1"
                            >
                                {getActivityIcon()}
                                <span className="text-xs">
                                    {getActivityLabel()}
                                </span>
                            </Badge>
                        </div>
                        <p className="text-muted-foreground text-xs">
                            {formatTimeAgo(activity.timestamp)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="text-foreground mb-3 text-sm">
                {activity.content}
            </div>

            {/* Assigned To (for response requests and subtasks) */}
            {activity.assignedTo && (
                <div className="mb-3 rounded border border-orange-200 bg-orange-50 p-2">
                    <p className="text-sm text-orange-800">
                        <strong>Assigned to:</strong> {activity.assignedTo.name}
                    </p>
                    <p className="text-xs text-orange-600">
                        🔔 Notification sent · Will appear in their Dashboard &
                        Time Manager
                    </p>
                </div>
            )}

            {/* Status Change Info */}
            {activity.type === "status_change" && activity.fromStatus && (
                <div className="bg-muted mb-3 rounded p-2 text-xs">
                    <span className="text-muted-foreground">
                        {activity.fromStatus}
                    </span>
                    {" → "}
                    <span className="text-foreground font-medium">
                        {activity.toStatus}
                    </span>
                </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsReplying(!isReplying)}
                >
                    Reply
                </Button>
                {activity.replies.length > 0 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowReplies(!showReplies)}
                    >
                        {showReplies ? (
                            <ChevronUp size={14} />
                        ) : (
                            <ChevronDown size={14} />
                        )}
                        <span className="ml-1">
                            {activity.replies.length}{" "}
                            {activity.replies.length === 1
                                ? "reply"
                                : "replies"}
                        </span>
                    </Button>
                )}
            </div>

            {/* Reply Input */}
            {isReplying && (
                <div className="mt-3 border-t pt-3">
                    <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="border-border bg-background focus:ring-primary w-full resize-y rounded border p-2 text-sm outline-none focus:ring-2"
                        rows={2}
                    />
                    <div className="mt-2 flex justify-end gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setIsReplying(false);
                                setReplyText("");
                            }}
                        >
                            Cancel
                        </Button>
                        <Button size="sm" onClick={handleReply}>
                            Send Reply
                        </Button>
                    </div>
                </div>
            )}

            {/* Replies */}
            {showReplies && activity.replies.length > 0 && (
                <div className="border-border mt-3 space-y-3 border-l-2 pl-4">
                    {activity.replies.map((reply) => (
                        <div key={reply.id} className="space-y-1">
                            <div className="flex items-center gap-2">
                                <div className="bg-muted text-foreground flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium">
                                    {reply.user.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="text-foreground text-xs font-medium">
                                    {reply.user.name}
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {formatTimeAgo(reply.timestamp)}
                                </span>
                            </div>
                            <p className="text-foreground text-sm">
                                {reply.content}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
