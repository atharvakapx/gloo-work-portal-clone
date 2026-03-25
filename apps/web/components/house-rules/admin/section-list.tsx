"use client";

import { DeleteSectionDialog } from "@/components/house-rules/admin/delete-section-dialog";
import { useAdminTeamRuleSections } from "@/hooks/team-rules/useAdminTeamRuleSections";
import { useReorderTeamRuleSections } from "@/hooks/team-rules/useReorderTeamRuleSections";
import type { TeamRuleSection } from "@gloo-work-portal/api-types";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import {
    DndContext,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

function SortableSectionRow({
    section,
    onDelete,
}: {
    section: TeamRuleSection;
    onDelete: (section: TeamRuleSection) => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: section.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="bg-card flex items-center gap-3 rounded-lg border px-4 py-3"
        >
            <button
                {...attributes}
                {...listeners}
                className="text-muted-foreground cursor-grab active:cursor-grabbing"
            >
                <GripVertical className="h-5 w-5" />
            </button>

            <div className="flex-1">
                <div className="font-medium">{section.tabTitle}</div>
                <div className="text-muted-foreground text-sm">
                    {section.title}
                </div>
            </div>

            <Badge
                variant={section.isPublished ? "default" : "secondary"}
                className={
                    section.isPublished
                        ? "bg-green-500/15 text-green-600 hover:bg-green-500/15 dark:text-green-400"
                        : ""
                }
            >
                {section.isPublished ? "Published" : "Draft"}
            </Badge>

            {!section.content && (
                <Badge
                    variant="outline"
                    className="text-yellow-600 dark:text-yellow-400"
                >
                    Empty
                </Badge>
            )}

            <Button variant="ghost" size="icon" asChild>
                <Link href={`/dashboard/house-rules/admin/${section.id}`}>
                    <Pencil className="h-4 w-4" />
                </Link>
            </Button>

            <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(section)}
            >
                <Trash2 className="text-destructive h-4 w-4" />
            </Button>
        </div>
    );
}

export function SectionList() {
    const queryClient = useQueryClient();
    const { data, isLoading } = useAdminTeamRuleSections();
    const { mutateAsync: reorder } = useReorderTeamRuleSections();
    const [deleteTarget, setDeleteTarget] = useState<TeamRuleSection | null>(
        null
    );

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const sections = data?.sections ?? [];

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = sections.findIndex((s) => s.id === active.id);
        const newIndex = sections.findIndex((s) => s.id === over.id);

        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = [...sections];
        const [moved] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, moved);

        // Optimistic update
        queryClient.setQueryData(
            ["admin-team-rule-sections"],
            (old: typeof data) => (old ? { ...old, sections: reordered } : old)
        );

        const orderedIds = reordered.map((s) => s.id);
        const toast = new ToastNotification("reorder-sections");

        try {
            await reorder({ orderedIds });
            toast.success("Sections reordered!");
        } catch {
            // Rollback on failure
            queryClient.invalidateQueries({
                queryKey: ["admin-team-rule-sections"],
            });
            toast.error("Failed to reorder sections");
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                ))}
            </div>
        );
    }

    if (!sections.length) {
        return (
            <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center">
                No sections yet. Click &quot;Add Section&quot; to create your
                first team rule section.
            </div>
        );
    }

    return (
        <>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={sections.map((s) => s.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="space-y-2">
                        {sections.map((section) => (
                            <SortableSectionRow
                                key={section.id}
                                section={section}
                                onDelete={setDeleteTarget}
                            />
                        ))}
                    </div>
                </SortableContext>
            </DndContext>

            {deleteTarget && (
                <DeleteSectionDialog
                    open={!!deleteTarget}
                    onClose={() => setDeleteTarget(null)}
                    sectionId={deleteTarget.id}
                    sectionTitle={deleteTarget.tabTitle}
                />
            )}
        </>
    );
}
