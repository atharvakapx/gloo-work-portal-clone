"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Lead } from "@gloo-work-portal/api-types";
import type { LeadPriorityValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { UpdateLead } from "./update-lead";

type LeadCardProps = {
    lead: Lead;
};

export default function LeadCard({ lead }: LeadCardProps) {
    const [openUpdate, setOpenUpdate] = useState(false);

    const { attributes, listeners, setNodeRef, transform } = useDraggable({
        id: lead.id,
    });

    const style = { transform: CSS.Translate.toString(transform) };

    // Helper: prevent drag interaction on buttons
    const stopDrag = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <>
            <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
                <div
                    className={cn(
                        "bg-card relative flex cursor-grab flex-col gap-2 rounded-lg border-l-4 p-4 shadow-sm hover:shadow-md",
                        lead.priority === "high"
                            ? "border-destructive"
                            : "border-primary"
                    )}
                >
                    <div className="flex items-start justify-between">
                        <div className="text-base font-semibold">
                            {lead.companyName}
                        </div>
                        <Button
                            size="icon"
                            variant="ghost"
                            onPointerDown={stopDrag}
                            onClick={() => setOpenUpdate(true)}
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="text-muted-foreground text-sm">
                        👤 {lead.owner.name}
                    </div>
                    <div className="text-muted-foreground text-sm">
                        💰 {lead.estimatedCost}
                    </div>
                    <div className="text-muted-foreground text-sm">
                        📄 {lead.type}
                    </div>

                    <div className="mt-2">
                        <PriorityBadge priority={lead.priority} />
                    </div>
                </div>
            </div>

            <UpdateLead
                open={openUpdate}
                defaultData={lead}
                setOpen={(v) => setOpenUpdate(v)}
            />
        </>
    );
}

function PriorityBadge({ priority }: { priority: LeadPriorityValue }) {
    return (
        <span
            className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                priority === "high"
                    ? "bg-destructive text-destructive-foreground border-destructive border"
                    : "bg-primary text-primary-foreground border-primary border"
            )}
        >
            {priority === "high" ? "High Priority" : "Low Priority"}
        </span>
    );
}
