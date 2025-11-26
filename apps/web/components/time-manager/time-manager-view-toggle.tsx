"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Calendar, List } from "lucide-react";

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
        <div className="flex items-center rounded-lg border p-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("calendar")}
                className={cn(
                    "h-8 px-3",
                    view === "calendar" && "bg-muted shadow-sm"
                )}
            >
                <Calendar className="mr-2 h-4 w-4" />
                Calendar
            </Button>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("queue")}
                className={cn(
                    "h-8 px-3",
                    view === "queue" && "bg-muted shadow-sm"
                )}
            >
                <List className="mr-2 h-4 w-4" />
                Task Queue
            </Button>
        </div>
    );
}
