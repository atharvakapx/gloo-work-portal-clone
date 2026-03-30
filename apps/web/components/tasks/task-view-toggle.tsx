"use client";

import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { LayoutGrid, Table } from "lucide-react";

type ViewType = "kanban" | "table";

type TaskViewToggleProps = {
    view: ViewType;
    onViewChange: (view: ViewType) => void;
};

export function TaskViewToggle({ view, onViewChange }: TaskViewToggleProps) {
    return (
        <div className="flex items-center rounded-lg border p-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("kanban")}
                className={cn(
                    "h-8 px-3",
                    view === "kanban" && "bg-muted shadow-sm"
                )}
            >
                <LayoutGrid className="mr-2 h-4 w-4" />
                Kanban
            </Button>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewChange("table")}
                className={cn(
                    "h-8 px-3",
                    view === "table" && "bg-muted shadow-sm"
                )}
            >
                <Table className="mr-2 h-4 w-4" />
                Table
            </Button>
        </div>
    );
}
