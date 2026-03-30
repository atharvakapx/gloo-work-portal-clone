"use client";

import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Calendar, ListTodo } from "lucide-react";

type ViewType = "calendar" | "queue";

type TimeManagerViewToggleProps = {
    view: ViewType;
    onViewChange: (view: ViewType) => void;
};

export function TimeManagerViewToggle({
    view,
    onViewChange,
}: TimeManagerViewToggleProps) {
    return (
        <div className="bg-muted/50 border-border flex items-center gap-1 rounded-lg border p-1">
            <button
                type="button"
                onClick={() => onViewChange("calendar")}
                className={cn(
                    "flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all",
                    view === "calendar"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
            >
                <Calendar className="size-4" />
                <span>Calendar</span>
            </button>
            <button
                type="button"
                onClick={() => onViewChange("queue")}
                className={cn(
                    "flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all",
                    view === "queue"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
            >
                <ListTodo className="size-4" />
                <span>Task Queue</span>
            </button>
        </div>
    );
}
