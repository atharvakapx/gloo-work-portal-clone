"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@gloo-work-portal/ui/components/select";
import {
    Bell,
    CheckSquare,
    MessageSquare,
    Paperclip,
    Send,
} from "lucide-react";
import { useState } from "react";
import type { ActivityType } from "./activity-types";

interface ActivityInputProps {
    onSubmit: (
        type: ActivityType,
        content: string,
        assignedTo?: { id: string; name: string }
    ) => void;
}

export function ActivityInput({ onSubmit }: ActivityInputProps) {
    const [activityType, setActivityType] = useState<ActivityType>("note");
    const [content, setContent] = useState("");
    const [selectedUser, setSelectedUser] = useState<string>("");

    // TODO: Fetch real users from API
    const availableUsers = [
        { id: "1", name: "Ryan K." },
        { id: "2", name: "Sarah M." },
        { id: "3", name: "John D." },
    ];

    const handleSubmit = () => {
        if (!content.trim()) return;

        // Validate assignment for response_request and subtask
        if (
            (activityType === "response_request" ||
                activityType === "subtask") &&
            !selectedUser
        ) {
            alert("Please assign this to someone");
            return;
        }

        const assignedTo = selectedUser
            ? availableUsers.find((u) => u.id === selectedUser)
            : undefined;

        onSubmit(activityType, content, assignedTo);

        // Reset form
        setContent("");
        setSelectedUser("");
    };

    const getPlaceholder = () => {
        switch (activityType) {
            case "note":
                return "Write a note...";
            case "response_request":
                return "What response do you need?";
            case "subtask":
                return "Describe the subtask...";
            default:
                return "Write a comment...";
        }
    };

    const requiresAssignment =
        activityType === "response_request" || activityType === "subtask";

    return (
        <div className="border-border bg-background border-t p-4">
            <div className="space-y-3">
                {/* Action Type Selector */}
                <div className="flex gap-2">
                    <button
                        onClick={() => setActivityType("note")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                            activityType === "note"
                                ? "border-blue-200 bg-blue-50 text-blue-800"
                                : "border-border hover:bg-muted"
                        }`}
                    >
                        <MessageSquare size={16} />
                        Note
                    </button>
                    <button
                        onClick={() => setActivityType("response_request")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                            activityType === "response_request"
                                ? "border-orange-200 bg-orange-50 text-orange-800"
                                : "border-border hover:bg-muted"
                        }`}
                    >
                        <Bell size={16} />
                        Request
                    </button>
                    <button
                        onClick={() => setActivityType("subtask")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                            activityType === "subtask"
                                ? "border-green-200 bg-green-50 text-green-800"
                                : "border-border hover:bg-muted"
                        }`}
                    >
                        <CheckSquare size={16} />
                        Subtask
                    </button>
                </div>

                {/* Assignment Selector (if required) */}
                {requiresAssignment && (
                    <div className="bg-muted/50 rounded-lg border p-3">
                        <label className="text-foreground mb-2 block text-sm font-medium">
                            Assign to:{" "}
                            <span className="text-destructive">*</span>
                        </label>
                        <Select
                            value={selectedUser}
                            onValueChange={setSelectedUser}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a person..." />
                            </SelectTrigger>
                            <SelectContent>
                                {availableUsers.map((user) => (
                                    <SelectItem key={user.id} value={user.id}>
                                        <div className="flex items-center gap-2">
                                            <div className="bg-primary text-primary-foreground flex h-6 w-6 items-center justify-center rounded-full text-xs">
                                                {user.name
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>
                                            {user.name}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-muted-foreground mt-2 text-xs">
                            🔔 They will receive a notification and this will
                            appear in their Dashboard & Time Manager
                        </p>
                    </div>
                )}

                {/* Content Input */}
                <div>
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={getPlaceholder()}
                        className="border-border bg-background focus:ring-primary w-full resize-y rounded-lg border p-3 text-sm outline-none focus:ring-2"
                        rows={3}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                handleSubmit();
                            }
                        }}
                    />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between">
                    <Button variant="ghost" size="sm">
                        <Paperclip size={16} className="mr-2" />
                        Attach
                    </Button>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setContent("");
                                setSelectedUser("");
                            }}
                        >
                            Clear
                        </Button>
                        <Button size="sm" onClick={handleSubmit}>
                            <Send size={16} className="mr-2" />
                            Send
                        </Button>
                    </div>
                </div>

                <p className="text-muted-foreground text-xs">
                    💡 All activities are timestamped. Press Cmd/Ctrl + Enter to
                    send.
                </p>
            </div>
        </div>
    );
}
