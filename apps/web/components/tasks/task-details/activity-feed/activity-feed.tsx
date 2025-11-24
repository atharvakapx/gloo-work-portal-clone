"use client";

import type { Task } from "@gloo-work-portal/api-types";
import { useState } from "react";
import { ActivityInput } from "./activity-input";
import { ActivityItem } from "./activity-item";
import type { Activity, ActivityType } from "./activity-types";

interface ActivityFeedProps {
    task: Task;
}

export function ActivityFeed({ task }: ActivityFeedProps) {
    // TODO: Fetch real activities from API
    const [activities, setActivities] = useState<Activity[]>([
        {
            id: "1",
            type: "note",
            user: { id: "1", name: "Ryan K." },
            timestamp: new Date("2024-07-07T10:40:00"),
            content: "Additional feedback from client",
            attachments: [],
            replies: [],
        },
        {
            id: "2",
            type: "status_change",
            user: { id: "1", name: "Ryan K." },
            timestamp: new Date("2024-07-07T10:47:00"),
            content: "Changed status from For Review to For Revision",
            fromStatus: "for_review",
            toStatus: "for_revision",
            replies: [],
        },
        {
            id: "3",
            type: "response_request",
            user: { id: "1", name: "Ryan K." },
            timestamp: new Date("2024-07-07T10:47:00"),
            content:
                "To include an additional product with the product we'll launch ultra mystifying LOL mixed image here",
            assignedTo: { id: "2", name: "Sarah M." },
            replies: [
                {
                    id: "3-1",
                    user: { id: "2", name: "Sarah M." },
                    timestamp: new Date("2024-07-07T11:30:00"),
                    content:
                        "I'll review this and get back to you by end of day.",
                },
            ],
        },
    ]);

    const handleAddActivity = (
        type: ActivityType,
        content: string,
        assignedTo?: { id: string; name: string }
    ) => {
        const newActivity: Activity = {
            id: Date.now().toString(),
            type,
            user: { id: "current-user", name: "Current User" },
            timestamp: new Date(),
            content,
            assignedTo,
            replies: [],
        };

        setActivities([newActivity, ...activities]);

        // TODO: Send to API and trigger notifications for response_request and subtask
    };

    return (
        <div className="bg-muted/20 flex h-full flex-col">
            {/* Header */}
            <div className="border-border bg-background border-b p-4">
                <h2 className="text-foreground text-lg font-semibold">
                    Activity
                </h2>
                <p className="text-muted-foreground text-sm">
                    Collaborate and track progress
                </p>
            </div>

            {/* Activity Stream */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {activities.length === 0 ? (
                    <div className="text-muted-foreground flex h-full items-center justify-center text-center text-sm">
                        No activity yet. Start the conversation!
                    </div>
                ) : (
                    activities.map((activity) => (
                        <ActivityItem key={activity.id} activity={activity} />
                    ))
                )}
            </div>

            {/* Input Area */}
            <ActivityInput onSubmit={handleAddActivity} />
        </div>
    );
}
