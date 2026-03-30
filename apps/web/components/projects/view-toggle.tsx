"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { LayoutGrid, List } from "lucide-react";

type ViewType = "grid" | "list";

type ViewToggleProps = {
    view: ViewType;
    onViewChange: (view: ViewType) => void;
};

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
    return (
        <div className="flex items-center rounded-lg border p-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("grid")}
                className={cn(
                    "h-8 px-3",
                    view === "grid" && "bg-muted shadow-sm"
                )}
            >
                <LayoutGrid className="mr-2 h-4 w-4" />
                Grid
            </Button>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("list")}
                className={cn(
                    "h-8 px-3",
                    view === "list" && "bg-muted shadow-sm"
                )}
            >
                <List className="mr-2 h-4 w-4" />
                List
            </Button>
        </div>
    );
}
