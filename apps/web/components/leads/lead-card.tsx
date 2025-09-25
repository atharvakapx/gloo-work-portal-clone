"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Lead } from "@gloo-work-portal/api-types";
import type { LeadPriorityValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    DollarSign,
    FileText,
    Folder,
    Pencil,
    TrendingUp,
    User,
} from "lucide-react";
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
                        "bg-card border-border relative flex cursor-grab flex-col gap-3 rounded-lg border p-4 shadow-md transition-all duration-200 hover:shadow-lg",
                        // Priority Border Style (Left side)
                        lead.priority === "high"
                            ? "border-l-destructive border-l-4"
                            : "border-l-primary border-l-4"
                    )}
                >
                    {/* HEADER: Title, Subtitle, & Actions */}
                    <div className="flex items-start justify-between">
                        <div className="flex min-w-0 flex-col pr-4">
                            {/* Project Name (Subtitle) */}
                            <div className="text-muted-foreground flex items-center gap-1 text-xs uppercase">
                                <Folder size={12} className="text-primary" />
                                <span className="truncate">
                                    {lead.projectName || "General Lead"}
                                </span>
                            </div>
                            {/* Company Name (Main Title) */}
                            <div className="text-foreground mt-0.5 truncate text-lg font-bold">
                                {lead.companyName}
                            </div>
                        </div>

                        {/* Action Button */}
                        <Button
                            size="icon"
                            variant="ghost"
                            className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                            onPointerDown={stopDrag}
                            onClick={() => setOpenUpdate(true)}
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* DETAILS GRID */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <DetailItem
                            icon={<User size={14} />}
                            label="Owner"
                            value={lead.owner.name}
                        />
                        <DetailItem
                            icon={<DollarSign size={14} />}
                            label="Value"
                            value={lead.estimatedValue || "N/A"}
                        />
                        <DetailItem
                            icon={<TrendingUp size={14} />}
                            label="Confidence"
                            value={`${lead.confidence}%`}
                        />
                        <DetailItem
                            icon={<FileText size={14} />}
                            label="Type"
                            value={Capitalize(lead.type)}
                        />
                    </div>

                    {/* FOOTER: Priority Badge */}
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

// --- Helper Components ---

function DetailItem({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{icon}</span>
            <span className="text-muted-foreground">
                {label}:{" "}
                <span className="text-foreground truncate font-medium">
                    {value}
                </span>
            </span>
        </div>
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
