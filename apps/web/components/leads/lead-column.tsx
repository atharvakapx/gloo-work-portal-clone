"use client";

import { useDroppable } from "@dnd-kit/core";
import type { Lead } from "@gloo-work-portal/api-types";
import LeadCard from "./lead-card";

type LeadColumnProps = {
    id: string;
    title: string;
    leads: Lead[];
};

export default function LeadColumn({ id, title, leads }: LeadColumnProps) {
    const { setNodeRef } = useDroppable({ id });

    return (
        <div className="border-border bg-muted/70 flex h-full w-80 min-w-80 flex-col rounded-lg border px-4 py-3 shadow-sm">
            <h2 className="text-foreground mb-4 text-base font-semibold tracking-tight">
                {title}
            </h2>

            <div
                ref={setNodeRef}
                className="flex flex-1 flex-col gap-3 overflow-y-auto"
            >
                {leads.map((lead) => (
                    <LeadCard key={lead.id} lead={lead} />
                ))}
            </div>
        </div>
    );
}
