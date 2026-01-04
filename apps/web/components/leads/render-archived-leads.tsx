"use client";

import { useArchivedLeads } from "@/hooks/leads/useArchivedLeads";
import type { Lead } from "@gloo-work-portal/api-types";
import { LEAD_STATUS } from "@gloo-work-portal/constants/db";
import type { Filter } from "@gloo-work-portal/types/api";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { Capitalize } from "@gloo-work-portal/utils/string";
import { useEffect, useState } from "react";
import { ArchivedLeadColumn } from "./archived-lead-column";

type RenderArchivedLeadsProps = {
    filter?: Filter;
};

export function RenderArchivedLeads({ filter }: RenderArchivedLeadsProps) {
    const { data, isLoading, isError } = useArchivedLeads({
        filter,
    });
    const [leads, setLeads] = useState<Lead[]>([]);

    useEffect(() => {
        if (data) {
            setLeads(data.leads);
        }
    }, [data]);

    if (isLoading) return <PageLoading />;
    if (isError) return <PageError />;
    if (!leads) return null;

    // Group leads by status - show all status columns like the main leads page
    const statusGroups = Object.entries(LEAD_STATUS).map(([key, value]) => ({
        key,
        label: Capitalize(value),
        leads: leads.filter((lead) => lead.status === value),
    }));

    return (
        <div className="flex h-[70vh] gap-8 pr-8">
            {statusGroups.map(({ key, label, leads }) => (
                <ArchivedLeadColumn key={key} title={label} leads={leads} />
            ))}
        </div>
    );
}
