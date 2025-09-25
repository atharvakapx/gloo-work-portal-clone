"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Lead } from "@gloo-work-portal/api-types";
import type { LeadPriorityValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Building2,
    DollarSign,
    FileText,
    Pencil,
    TrendingUp,
    User,
} from "lucide-react";
import { useState } from "react";
import { UpdateLead } from "./update-lead";

type LeadCardProps = {
    lead: Lead;
    isDragOverlay?: boolean;
};

export default function LeadCard({
    lead,
    isDragOverlay = false,
}: LeadCardProps) {
    const [openUpdate, setOpenUpdate] = useState(false);

    const { attributes, listeners, setNodeRef, transform, isDragging } =
        useDraggable({
            id: lead.id,
            disabled: isDragOverlay,
        });

    const style = { transform: CSS.Translate.toString(transform) };

    // Helper: prevent drag interaction on buttons
    const stopDrag = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <>
            <div
                ref={setNodeRef}
                style={style}
                {...attributes}
                {...(isDragOverlay ? {} : listeners)}
                className={cn(isDragging ? "opacity-50" : "opacity-100")}
            >
                <div
                    className={cn(
                        "bg-card border-border relative flex cursor-grab flex-col gap-3 rounded-lg border p-4 shadow-md transition-all duration-200 hover:shadow-lg",
                        // Priority Border Style (Left side)
                        lead.priority === "high"
                            ? "border-l-destructive border-l-4"
                            : "border-l-primary border-l-4",
                        // Drag overlay specific styles
                        isDragOverlay && "border-primary border-2 shadow-2xl"
                    )}
                >
                    {/* HEADER: Title, Subtitle, & Actions */}
                    <div className="flex items-start justify-between">
                        <div className="flex min-w-0 flex-col pr-4">
                            {/* Project Name (Main Title) */}
                            <div className="text-foreground mt-0.5 truncate text-lg font-bold">
                                {lead.projectName || "General Lead"}
                            </div>
                        </div>

                        {/* Action Button - Only show when not drag overlay */}
                        {!isDragOverlay && (
                            <Button
                                size="icon"
                                variant="ghost"
                                className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                                onPointerDown={stopDrag}
                                onClick={() => setOpenUpdate(true)}
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    {/* DETAILS LAYOUT */}
                    <div className="flex flex-col gap-2">
                        {/* Row 1: Company */}
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    <Building2 size={14} />
                                </span>
                                <span className="text-muted-foreground">
                                    Company:
                                </span>
                            </div>
                            <div className="text-foreground truncate pl-6 text-sm font-medium">
                                {lead.companyName}
                            </div>
                        </div>

                        {/* Row 2: Owner */}
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    <User size={14} />
                                </span>
                                <span className="text-muted-foreground">
                                    Owner:
                                </span>
                            </div>
                            <div className="text-foreground truncate pl-6 text-sm font-medium">
                                {lead.owner.name}
                            </div>
                        </div>

                        {/* Row 3: Confidence and Type (side by side) */}
                        <div className="grid grid-cols-2 gap-x-4">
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

                        {/* Row 4: Value */}
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    <DollarSign size={14} />
                                </span>
                                <span className="text-muted-foreground">
                                    Value:
                                </span>
                            </div>
                            <div className="text-foreground truncate pl-6 text-sm font-medium">
                                {lead.estimatedValue || "N/A"}
                            </div>
                        </div>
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
