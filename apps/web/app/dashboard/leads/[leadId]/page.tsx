"use client";

import { LeadDetails } from "@/components/leads/lead-details";

export default function LeadPage() {
    return (
        <div className="flex max-h-full w-full flex-col justify-center overflow-auto">
            <LeadDetails />
        </div>
    );
}
