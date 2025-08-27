"use client";

import { useLeads } from "@/hooks/leads/useLeads";
import { useUpdateLead } from "@/hooks/leads/useUpdateLead";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import type { Lead } from "@gloo-work-portal/api-types";
import { LEAD_STATUS } from "@gloo-work-portal/constants/db";
import type { LeadStatusValue } from "@gloo-work-portal/types/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { UpdateLeadSchema } from "@gloo-work-portal/validators/lead";
import { useEffect, useState } from "react";
import LeadColumn from "./lead-column";

export function RenderLeads() {
    const { data, isLoading, isError } = useLeads();
    const [leads, setLeads] = useState<Lead[]>([]);
    const { mutateAsync } = useUpdateLead();

    useEffect(() => {
        if (data) {
            setLeads(data.leads);
        }
    }, [data]);

    if (isLoading) return <PageLoading />;
    if (isError) return <PageError />;
    if (!leads) return null;

    // Group leads by status
    const statusGroups = Object.entries(LEAD_STATUS).map(([key, value]) => ({
        key,
        label: Capitalize(value),
        leads: leads.filter((lead) => lead.status === value),
    }));

    async function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        //👇🏻 no reaction if it is not over a column
        if (!over) return;
        const leadId = active.id as string;
        const newStatus = over.id as LeadStatusValue;

        // Find the lead to check current status
        const currentLead = leads.find((lead) => lead.id === leadId);
        if (!currentLead || currentLead.status === newStatus) return;

        const prevLeads = [...leads];

        setLeads((prevLeads) =>
            prevLeads.map((lead) =>
                lead.id === leadId ? { ...lead, status: newStatus } : lead
            )
        );

        updateLeadStatusHandler({
            id: leadId,
            status: newStatus,
            onFailed: () => setLeads(prevLeads),
        });
    }

    async function updateLeadStatusHandler({
        id,
        status,
        onFailed,
    }: {
        id: string;
        status: LeadStatusValue;
        onFailed?: () => void;
    }) {
        const toast = new ToastNotification("update-lead-status");

        try {
            const payload: Partial<UpdateLeadSchema> & { id: string } = {
                id,
                status,
            };

            toast.loading("Updating lead");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Lead updated successfully!");
        } catch (error) {
            toast.error("Failed to update lead", {
                description: getErrorMessage(error),
            });
            onFailed?.();
        }
    }

    return (
        <div className="h-full overflow-x-auto">
            <DndContext
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <div className="flex h-[70dvh] max-w-[50vw] gap-8">
                    {statusGroups.map(({ key, label, leads }) => (
                        <LeadColumn
                            key={key}
                            id={LEAD_STATUS[key as keyof typeof LEAD_STATUS]}
                            title={label}
                            leads={leads}
                        />
                    ))}
                </div>
            </DndContext>
        </div>
    );
}
