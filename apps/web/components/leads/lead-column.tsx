"use client";

import { useDndMonitor, useDroppable } from "@dnd-kit/core";
import type { Lead } from "@gloo-work-portal/api-types";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import LeadCard from "./lead-card";

type LeadColumnProps = {
    id: string;
    title: string;
    leads: Lead[];
    isAdmin?: boolean;
};

export default function LeadColumn({
    id,
    title,
    leads,
    isAdmin,
}: LeadColumnProps) {
    if (isAdmin) {
        return (
            <DroppableLeadColumn
                id={id}
                title={title}
                leads={leads}
                isAdmin={isAdmin}
            />
        );
    }

    return <StaticLeadColumn id={id} title={title} leads={leads} />;
}

function StaticLeadColumn({ title, leads }: Omit<LeadColumnProps, "isAdmin">) {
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
                    <LeadCard key={lead.id} lead={lead} isAdmin={false} />
                ))}

                {leads.length === 0 && (
                    <div className="border-muted-foreground/30 text-muted-foreground flex min-h-32 flex-1 items-center justify-center rounded-lg border-2 border-dashed transition-all duration-200">
                        <p className="text-center text-sm">No leads</p>
                    </div>
                )}
            </div>
        </div>
    );
}

function DroppableLeadColumn({ id, title, leads, isAdmin }: LeadColumnProps) {
    const { setNodeRef, isOver } = useDroppable({ id });
    const [isDragging, setIsDragging] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Monitor drag state to conditionally disable overflow
    useDndMonitor({
        onDragStart: () => setIsDragging(true),
        onDragEnd: () => setIsDragging(false),
    });

    // Auto-scroll functionality when dragging near edges
    useEffect(() => {
        if (!isDragging || !scrollRef.current) return;

        const scrollContainer = scrollRef.current;
        let animationId: number;

        const handleMouseMove = (e: MouseEvent) => {
            const rect = scrollContainer.getBoundingClientRect();
            const scrollTop = scrollContainer.scrollTop;
            const scrollHeight = scrollContainer.scrollHeight;
            const clientHeight = scrollContainer.clientHeight;

            const threshold = 50; // pixels from top/bottom to trigger scroll
            const scrollSpeed = 5;

            if (e.clientY < rect.top + threshold && scrollTop > 0) {
                // Scroll up
                scrollContainer.scrollTop = Math.max(
                    0,
                    scrollTop - scrollSpeed
                );
            } else if (
                e.clientY > rect.bottom - threshold &&
                scrollTop < scrollHeight - clientHeight
            ) {
                // Scroll down
                scrollContainer.scrollTop = Math.min(
                    scrollHeight - clientHeight,
                    scrollTop + scrollSpeed
                );
            }
        };

        const animate = () => {
            animationId = requestAnimationFrame(animate);
        };

        document.addEventListener("mousemove", handleMouseMove);
        animate();

        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            cancelAnimationFrame(animationId);
        };
    }, [isDragging]);

    return (
        <div
            ref={setNodeRef}
            className={cn(
                "border-border bg-muted/70 flex h-full w-80 min-w-80 flex-col rounded-lg border px-4 py-3 shadow-sm transition-all duration-200",
                // Visual feedback when dragging over
                isOver && "border-primary bg-primary/5 border-2 shadow-lg"
            )}
        >
            <h2 className="text-foreground mb-4 text-base font-semibold tracking-tight">
                {title}{" "}
                {leads.length > 0 && (
                    <span className="text-muted-foreground text-sm">
                        ({leads.length})
                    </span>
                )}
            </h2>

            <div
                ref={scrollRef}
                className="flex min-h-20 flex-1 flex-col gap-3 overflow-y-auto"
            >
                {leads.map((lead) => (
                    <LeadCard key={lead.id} lead={lead} isAdmin={isAdmin} />
                ))}

                {/* Empty space at bottom to ensure drop area when column is full */}
                {leads.length > 0 && (
                    <div
                        className={cn(
                            "min-h-16 rounded-lg transition-all duration-200",
                            isOver &&
                                "bg-primary/10 border-primary/30 border-2 border-dashed"
                        )}
                    />
                )}

                {/* Show helpful message when column is empty */}
                {leads.length === 0 && (
                    <div
                        className={cn(
                            "flex min-h-32 flex-1 items-center justify-center rounded-lg border-2 border-dashed transition-all duration-200",
                            isOver
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-muted-foreground/30 text-muted-foreground"
                        )}
                    >
                        <p className="text-center text-sm">
                            {isOver ? "Drop lead here" : "No leads"}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
