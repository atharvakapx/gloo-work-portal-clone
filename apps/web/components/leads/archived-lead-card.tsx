"use client";

import type { Lead } from "@gloo-work-portal/api-types";
import type { LeadClassificationValue } from "@gloo-work-portal/types/db";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { formatNumber } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import {
    Briefcase,
    Building2,
    DollarSign,
    TrendingUp,
    User,
} from "lucide-react";

type ArchivedLeadCardProps = {
    lead: Lead;
};

export function ArchivedLeadCard({ lead }: ArchivedLeadCardProps) {
    return (
        <div
            className={cn(
                "bg-card border-border relative flex flex-col gap-3 rounded-lg border p-4 shadow-md transition-all duration-200 hover:shadow-lg",
                // Grey left border for archived leads
                "border-l-4 border-l-gray-400"
            )}
        >
            {/* title */}
            <span className="text-foreground mt-0.5 line-clamp-2 text-lg font-bold">
                {lead.projectName || "General Lead"}
            </span>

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

            {/* FOOTER: Classification Badge */}
            <div className="mt-2 flex h-6 items-center justify-between">
                <span>
                    <ClassificationBadge classification={lead.classification} />
                </span>
            </div>
        </div>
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
