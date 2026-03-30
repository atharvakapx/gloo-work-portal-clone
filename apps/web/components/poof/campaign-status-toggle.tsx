"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Archive, CircleCheck } from "lucide-react";

type CampaignStatusToggleProps = {
    status: "active" | "archived";
    onStatusChange: (status: "active" | "archived") => void;
};

export function CampaignStatusToggle({
    status,
    onStatusChange,
}: CampaignStatusToggleProps) {
    return (
        <div className="flex items-center rounded-lg border p-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onStatusChange("active")}
                className={cn(
                    "h-8 px-3",
                    status === "active" && "bg-muted shadow-sm"
                )}
            >
                <CircleCheck className="mr-2 h-4 w-4" />
                Active
            </Button>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onStatusChange("archived")}
                className={cn(
                    "h-8 px-3",
                    status === "archived" && "bg-muted shadow-sm"
                )}
            >
                <Archive className="mr-2 h-4 w-4" />
                Archived
            </Button>
        </div>
    );
}
