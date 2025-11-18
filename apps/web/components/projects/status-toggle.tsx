"use client";

import { PROJECT_STATUS } from "@gloo-work-portal/constants/db";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Archive, CircleCheck } from "lucide-react";

type StatusToggleProps = {
    status: ProjectStatusValue;
    onStatusChange: (status: ProjectStatusValue) => void;
};

export function StatusToggle({ status, onStatusChange }: StatusToggleProps) {
    return (
        <div className="flex items-center rounded-lg border p-1">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onStatusChange(PROJECT_STATUS.ACTIVE)}
                className={cn(
                    "h-8 px-3",
                    status === PROJECT_STATUS.ACTIVE && "bg-muted shadow-sm"
                )}
            >
                <CircleCheck className="mr-2 h-4 w-4" />
                Active
            </Button>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => onStatusChange(PROJECT_STATUS.COMPLETED)}
                className={cn(
                    "h-8 px-3",
                    status === PROJECT_STATUS.COMPLETED && "bg-muted shadow-sm"
                )}
            >
                <Archive className="mr-2 h-4 w-4" />
                Archived
            </Button>
        </div>
    );
}
