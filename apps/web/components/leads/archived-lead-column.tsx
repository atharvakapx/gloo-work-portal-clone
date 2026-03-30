"use client";

import type { Lead } from "@gloo-work-portal/api-types";
import { ArchivedLeadCard } from "./archived-lead-card";

type ArchivedLeadColumnProps = {
    title: string;
    leads: Lead[];
};

export function ArchivedLeadColumn({ title, leads }: ArchivedLeadColumnProps) {
    return (
        <div className="border-border bg-muted/70 flex h-full w-80 min-w-80 flex-col rounded-lg border px-4 py-3 shadow-sm transition-all duration-200">
            <h2 className="text-foreground mb-4 text-base font-semibold tracking-tight">
                {title}{" "}
                {leads.length > 0 && (
                    <span className="text-muted-foreground text-sm">
                        ({leads.length})
                    </span>
                )}
            </h2>

            <div className="flex min-h-20 flex-1 flex-col gap-3 overflow-y-auto">
                {leads.map((lead) => (
                    <ArchivedLeadCard key={lead.id} lead={lead} />
                ))}

                {/* Empty space at bottom */}
                {leads.length > 0 && (
                    <div className="min-h-16 rounded-lg transition-all duration-200" />
                )}

                {/* Show helpful message when column is empty */}
                {leads.length === 0 && (
                    <div className="border-muted-foreground/30 text-muted-foreground flex min-h-32 flex-1 items-center justify-center rounded-lg border-2 border-dashed transition-all duration-200">
                        <p className="text-center text-sm">No leads</p>
                    </div>
                )}
            </div>
        </div>
    );
}
