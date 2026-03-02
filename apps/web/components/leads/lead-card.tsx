"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { Lead } from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import type { LeadClassificationValue } from "@gloo-work-portal/types/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Briefcase,
    Building2,
    DollarSign,
    Pencil,
    TrendingUp,
    User,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DeleteLead } from "./delete-lead";
import { UpdateLead } from "./update-lead";

type LeadCardProps = {
    lead: Lead;
    isDragOverlay?: boolean;
    isAdmin?: boolean;
};

export default function LeadCard({
    lead,
    isDragOverlay = false,
    isAdmin = true,
}: LeadCardProps) {
    const [openUpdate, setOpenUpdate] = useState(false);
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const canDelete = useMemo(() => {
        return hasAppAccess({
            user,
            app: APPS.SALES_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.ADMIN,
        });
    }, [user]);

    const { attributes, listeners, setNodeRef, transform, isDragging } =
        useDraggable({
            id: lead.id,
            disabled: isDragOverlay || !isAdmin,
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
                        "bg-card border-border relative flex flex-col gap-3 rounded-lg border p-4 shadow-md transition-all duration-200 hover:shadow-lg",
                        isAdmin ? "cursor-grab" : "cursor-default",
                        // Priority Border Style (Left side)
                        lead.classification === "project"
                            ? "border-l-destructive border-l-4"
                            : "border-l-primary border-l-4",
                        // Drag overlay specific styles
                        isDragOverlay && "border-primary border-2 shadow-2xl"
                    )}
                >
                    {/* title */}
                    <Link
                        href={`/dashboard/leads/${lead.id}?redirectView=kanban`}
                        className="text-foreground mt-0.5 line-clamp-2 text-lg font-bold hover:underline"
                    >
                        {lead.projectName || "General Lead"}
                    </Link>

                    {/* DETAILS LAYOUT */}
                    <div className="flex flex-col gap-3">
                        {/* Row 1: Company */}
                        <div className="flex items-center gap-2 text-sm">
                            <Building2
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground truncate font-medium">
                                {lead.companyName}
                            </span>
                        </div>

                        {/* Row 2: Owner */}
                        <div className="flex items-center gap-2 text-sm">
                            <User
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground truncate font-medium">
                                {lead.owner.name}
                            </span>
                        </div>

                        {/* Row 3: Type */}
                        <div className="flex items-center gap-2 text-sm">
                            <Briefcase
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground font-medium">
                                {Capitalize(lead.type)}
                            </span>
                        </div>

                        {/* Row 4: Confidence */}
                        <div className="flex items-center gap-2 text-sm">
                            <TrendingUp
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground font-medium">
                                {lead.confidence}%
                            </span>
                        </div>

                        {/* Row 5: Value */}
                        <div className="flex items-center gap-2 text-sm">
                            <DollarSign
                                size={16}
                                className="text-muted-foreground flex-shrink-0"
                            />
                            <span className="text-foreground font-medium">
                                {lead.estimatedValue
                                    ? `$${formatNumber(Number(lead.estimatedValue) - Number(lead.estimatedCost))}`
                                    : "N/A"}
                            </span>
                        </div>
                    </div>

                    {/* FOOTER: Priority Badge | Action buttons */}
                    <div className="mt-2 flex h-6 items-center justify-between">
                        <span>
                            <ClassificationBadge
                                classification={lead.classification}
                            />
                        </span>

                        {/* Action Buttons - Edit for owner/admin, Delete for admin only */}
                        {!isDragOverlay && isAdmin && (
                            <div className="flex gap-1">
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground h-8 w-8 flex-shrink-0 p-2"
                                    onPointerDown={stopDrag}
                                    onClick={() => setOpenUpdate(true)}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>

                                {canDelete && (
                                    <DeleteLead
                                        onPointerDown={stopDrag}
                                        id={lead.id}
                                    />
                                )}
                            </div>
                        )}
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
function ClassificationBadge({
    classification,
}: {
    classification: LeadClassificationValue;
}) {
    return (
        <span
            className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                classification === "project"
                    ? "bg-destructive text-destructive-foreground border-destructive border"
                    : "bg-primary text-primary-foreground border-primary border"
            )}
        >
            {Capitalize(classification)}
        </span>
    );
}
