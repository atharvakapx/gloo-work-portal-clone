"use client";

import { useLeads } from "@/hooks/leads/useLeads";
import { useUpdateLead } from "@/hooks/leads/useUpdateLead";
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { Lead } from "@gloo-work-portal/api-types";
import { LEAD_STATUS } from "@gloo-work-portal/constants/db";
import type { Filter } from "@gloo-work-portal/types/api";
import type { LeadStatusValue } from "@gloo-work-portal/types/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { UpdateLeadSchema } from "@gloo-work-portal/validators/lead";
import { useEffect, useState } from "react";
import LeadCard from "./lead-card";
import LeadColumn from "./lead-column";

type RenderLeadsProps = {
    filter?: Filter;
    isAdmin?: boolean;
};

export function RenderLeads({ filter, isAdmin }: RenderLeadsProps) {
    const { data, isLoading, isError } = useLeads({
        noPagination: true,
        filter,
    });
    const [leads, setLeads] = useState<Lead[]>([]);
    const [activeLead, setActiveLead] = useState<Lead | null>(null);
    const { mutateAsync } = useUpdateLead();

    // Configure sensors for better drag interaction
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // Require 8px of movement before dragging starts
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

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

    function handleDragStart(event: DragStartEvent) {
        const { active } = event;
        const draggedLead = leads.find((lead) => lead.id === active.id);
        setActiveLead(draggedLead || null);
    }

    async function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        // Clear the active lead
        setActiveLead(null);

        //👇🏻 no reaction if it is not over a column
        if (!over) return;

        const leadId = active.id as string;
        const newStatus = over.id as LeadStatusValue;

        // Find the lead to check current status
        const currentLead = leads.find((lead) => lead.id === leadId);
        if (!currentLead || currentLead.status === newStatus) return;

        // Store previous state for rollback
        const prevLeads = [...leads];

        // Optimistically update UI
        setLeads((prevLeads) =>
            prevLeads.map((lead) =>
                lead.id === leadId ? { ...lead, status: newStatus } : lead
            )
        );

        // Update backend with rollback on failure
        updateLeadStatusHandler({
            id: leadId,
            status: newStatus,
            statusFrom: currentLead.status,
            onFailed: () => setLeads(prevLeads),
        });
    }

    async function updateLeadStatusHandler({
        id,
        status,
        statusFrom,
        onFailed,
    }: {
        id: string;
        status: LeadStatusValue;
        statusFrom: LeadStatusValue;
        onFailed?: () => void;
    }) {
        const toast = new ToastNotification("update-lead-status");

        try {
            const payload: Partial<UpdateLeadSchema> & { id: string } = {
                id,
                status,
                statusFrom,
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

    const columnsContent = (
        <div className="flex h-[70vh] gap-8 pr-8">
            {statusGroups.map(({ key, label, leads }) => (
                <LeadColumn
                    key={key}
                    id={LEAD_STATUS[key as keyof typeof LEAD_STATUS]}
                    title={label}
                    leads={leads}
                    isAdmin={isAdmin}
                />
            ))}
        </div>
    );

    if (!isAdmin) {
        return <DndContext>{columnsContent}</DndContext>;
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            {columnsContent}

            <DragOverlay>
                {activeLead ? (
                    <div className="cursor-grabbing">
                        <LeadCard lead={activeLead} isDragOverlay={true} />
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}
