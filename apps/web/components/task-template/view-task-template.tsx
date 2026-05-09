"use client";

import { GlassCard } from "@/components/ui/glass/glass-card";
import { useDeleteTemplateSubtask } from "@/hooks/task-templates/useDeleteTemplateSubtask";
import { useReorderTemplateSubtasks } from "@/hooks/task-templates/useReorderTemplateSubtasks";
import { useTaskTemplate } from "@/hooks/task-templates/useTaskTemplate";
import type {
    TaskTemplate,
    TemplateSubtask,
} from "@gloo-work-portal/api-types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@gloo-work-portal/ui/components/alert-dialog";
import { Badge } from "@gloo-work-portal/ui/components/badge";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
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
import { useQueryClient } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import {
    Calendar,
    Clock,
    ExternalLink,
    GripVertical,
    Link2,
    ListTodo,
    Pencil,
    Plus,
    Tag,
    Trash2,
    Users,
} from "lucide-react";
import { useState } from "react";
import { SubtemplateForm } from "./template-subtask-form";

type Props = {
    open: boolean;
    templateId: string;
    setOpen: (open: boolean) => void;
};

function SortableSubtaskRow({
    subtask,
    onEdit,
    onDelete,
}: {
    subtask: TemplateSubtask;
    onEdit: (subtask: TemplateSubtask) => void;
    onDelete: (id: string) => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: subtask.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div ref={setNodeRef} style={style}>
            <GlassCard className="group p-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                        <button
                            type="button"
                            {...attributes}
                            {...listeners}
                            aria-label="Drag to reorder subtask"
                            className="text-muted-foreground mt-0.5 shrink-0 cursor-grab active:cursor-grabbing"
                        >
                            <GripVertical className="size-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold">
                                    {subtask.title}
                                </p>
                                {subtask.isUrgent && (
                                    <Badge
                                        variant="destructive"
                                        className="px-1.5 py-0 text-[10px]"
                                    >
                                        Urgent
                                    </Badge>
                                )}
                            </div>
                            {subtask.description && (
                                <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                                    {subtask.description.replace(
                                        /<[^>]*>/g,
                                        ""
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 opacity-0 group-hover:opacity-100"
                            onClick={() => onEdit(subtask)}
                        >
                            <Pencil className="size-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive size-7 opacity-0 group-hover:opacity-100"
                            onClick={() => onDelete(subtask.id)}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                </div>

                {/* Meta row */}
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                    {subtask.estimatedHours && (
                        <div className="text-muted-foreground flex items-center gap-1">
                            <Clock size={12} />
                            {formatHours(subtask.estimatedHours)}
                        </div>
                    )}
                    {subtask.startDate && (
                        <div className="text-muted-foreground flex items-center gap-1">
                            <Calendar size={12} />
                            {subtask.startDate}
                            {subtask.dueDate && ` - ${subtask.dueDate}`}
                        </div>
                    )}
                    {!subtask.isBillable && (
                        <Badge
                            variant="outline"
                            className="text-muted-foreground px-1.5 py-0 text-[10px]"
                        >
                            Non-billable
                        </Badge>
                    )}
                </div>

                {/* Assignees */}
                {subtask.assignees && subtask.assignees.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                        {subtask.assignees.map((assignee) => (
                            <Badge
                                key={assignee.id}
                                variant="outline"
                                className="text-xs"
                            >
                                {assignee.name}
                            </Badge>
                        ))}
                    </div>
                )}
            </GlassCard>
        </div>
    );
}

function formatHours(hours: string | null): string {
    if (!hours) return "-";
    const num = parseFloat(hours);
    if (isNaN(num)) return "-";
    if (num < 1) {
        const minutes = Math.round(num * 60);
        return `${minutes} min`;
    }
    const h = Math.floor(num);
    const m = Math.round((num - h) * 60);
    if (m === 0) return `${h}h`;
    return `${h}h ${m}min`;
}

export function ViewTaskTemplate({ templateId, setOpen, open }: Props) {
    const { data: template, isLoading } = useTaskTemplate(templateId, open);

    const [showAddForm, setShowAddForm] = useState(false);
    const [editingSubtask, setEditingSubtask] =
        useState<TemplateSubtask | null>(null);
    const [deleteSubtaskId, setDeleteSubtaskId] = useState<string | null>(null);

    const { mutateAsync: deleteSubtask } = useDeleteTemplateSubtask();
    const { mutateAsync: reorderSubtasks } = useReorderTemplateSubtasks();
    const queryClient = useQueryClient();

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    async function handleSubtaskDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        if (!over || active.id === over.id || !template?.subtasks) return;

        const subtasks = template.subtasks;
        const oldIndex = subtasks.findIndex((s) => s.id === active.id);
        const newIndex = subtasks.findIndex((s) => s.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = [...subtasks];
        const [moved] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, moved);

        const queryKey = ["task-templates", template.id];

        // Optimistic update
        queryClient.setQueryData<TaskTemplate | undefined>(queryKey, (old) =>
            old ? { ...old, subtasks: reordered } : old
        );

        const toast = new ToastNotification("reorder-template-subtasks");
        try {
            await reorderSubtasks({
                templateId: template.id,
                orderedIds: reordered.map((s) => s.id),
            });
            toast.success("Subtasks reordered!");
        } catch (error) {
            // Rollback on failure
            queryClient.invalidateQueries({ queryKey });
            toast.error("Failed to reorder subtasks", {
                description: getErrorMessage(error),
            });
        }
    }

    async function handleDeleteSubtask() {
        if (!deleteSubtaskId || !template) return;
        const toast = new ToastNotification("delete-template-subtask");
        try {
            toast.loading("Deleting subtask");
            const response = await deleteSubtask({
                templateId: template.id,
                subtaskId: deleteSubtaskId,
            });
            if (!response.success) throw new Error(response.message);
            toast.success("Subtask deleted successfully!");
            setDeleteSubtaskId(null);
        } catch (error) {
            toast.error("Failed to delete subtask", {
                description: getErrorMessage(error),
            });
        }
    }

    function handleFormSaved() {
        setShowAddForm(false);
        setEditingSubtask(null);
    }

    const sanitizedDescription = template?.description
        ? DOMPurify.sanitize(template.description)
        : "";

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent
                className="flex max-h-[85vh] flex-col sm:max-w-3xl"
                onPointerDownOutside={(e) => e.stopPropagation()}
                onInteractOutside={(e) => e.stopPropagation()}
            >
                <DialogHeader className="shrink-0">
                    <DialogTitle className="text-xl font-semibold">
                        Template Details
                    </DialogTitle>
                </DialogHeader>

                {isLoading || !template ? (
                    <PageLoading />
                ) : (
                    <div className="flex-1 space-y-6 overflow-y-auto pr-1 pt-2">
                        {/* Header */}
                        <div>
                            <h3 className="text-xl font-semibold">
                                {template.name}
                            </h3>
                            <div className="text-muted-foreground mt-1 text-xs">
                                Created by {template.createdBy.name}
                            </div>
                        </div>

                        {/* Overview Card */}
                        <GlassCard className="p-5">
                            <div className="grid grid-cols-2 gap-4">
                                {/* Category */}
                                <div className="flex items-center gap-2.5">
                                    <Tag
                                        size={15}
                                        className="text-muted-foreground shrink-0"
                                    />
                                    <div>
                                        <p className="text-muted-foreground text-xs">
                                            Category
                                        </p>
                                        <Badge
                                            variant="secondary"
                                            className="mt-0.5"
                                        >
                                            {template.category.name}
                                        </Badge>
                                    </div>
                                </div>

                                {/* Client */}
                                {template.client?.name && (
                                    <div className="flex items-center gap-2.5">
                                        <Users
                                            size={15}
                                            className="text-muted-foreground shrink-0"
                                        />
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Client
                                            </p>
                                            <p className="mt-0.5 text-sm font-medium">
                                                {template.client.name}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Estimated Duration */}
                                {template.estimatedHours && (
                                    <div className="flex items-center gap-2.5">
                                        <Clock
                                            size={15}
                                            className="text-muted-foreground shrink-0"
                                        />
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Est. Duration
                                            </p>
                                            <p className="mt-0.5 text-sm font-medium">
                                                {formatHours(
                                                    template.estimatedHours
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Assignees */}
                                {template.assignees &&
                                    template.assignees.length > 0 && (
                                        <div className="col-span-2 flex items-start gap-2.5">
                                            <Users
                                                size={15}
                                                className="text-muted-foreground mt-0.5 shrink-0"
                                            />
                                            <div>
                                                <p className="text-muted-foreground text-xs">
                                                    Assignees
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1.5">
                                                    {template.assignees.map(
                                                        (assignee) => (
                                                            <Badge
                                                                key={
                                                                    assignee.id
                                                                }
                                                                variant="outline"
                                                            >
                                                                {assignee.name}
                                                            </Badge>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </GlassCard>

                        {/* Description */}
                        {sanitizedDescription && (
                            <div className="flex flex-col gap-2">
                                <span className="text-muted-foreground text-sm font-medium">
                                    Description
                                </span>
                                <div
                                    className="tiptap prose prose-sm dark:prose-invert border-border max-h-60 overflow-auto rounded-lg border p-4"
                                    dangerouslySetInnerHTML={{
                                        __html: sanitizedDescription,
                                    }}
                                />
                            </div>
                        )}

                        {/* Additional Links */}
                        {template.additionalLinks &&
                            template.additionalLinks.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2">
                                        <Link2
                                            size={14}
                                            className="text-muted-foreground"
                                        />
                                        <span className="text-muted-foreground text-sm font-medium">
                                            Additional Links
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {template.additionalLinks.map(
                                            (link, index) => (
                                                <GlassCard
                                                    key={index}
                                                    className="p-3"
                                                >
                                                    <a
                                                        href={
                                                            link.link.startsWith(
                                                                "http"
                                                            )
                                                                ? link.link
                                                                : `https://${link.link}`
                                                        }
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary flex items-start gap-2 text-sm hover:underline"
                                                    >
                                                        <ExternalLink
                                                            size={14}
                                                            className="mt-0.5 shrink-0"
                                                        />
                                                        <span className="break-all">
                                                            {link.description ||
                                                                link.link}
                                                        </span>
                                                    </a>
                                                </GlassCard>
                                            )
                                        )}
                                    </div>
                                </div>
                            )}

                        {/* Subtasks */}
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ListTodo
                                        size={15}
                                        className="text-muted-foreground shrink-0"
                                    />
                                    <span className="text-sm font-semibold">
                                        Subtasks
                                        {template.subtasks &&
                                            template.subtasks.length > 0 &&
                                            ` (${template.subtasks.length})`}
                                    </span>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowAddForm(true)}
                                >
                                    <Plus className="mr-1 size-3.5" />
                                    Add Subtask
                                </Button>
                            </div>

                            {/* Existing subtasks */}
                            {template.subtasks &&
                                template.subtasks.length > 0 && (
                                    <DndContext
                                        sensors={sensors}
                                        collisionDetection={closestCenter}
                                        onDragEnd={handleSubtaskDragEnd}
                                    >
                                        <SortableContext
                                            items={template.subtasks.map(
                                                (s) => s.id
                                            )}
                                            strategy={
                                                verticalListSortingStrategy
                                            }
                                        >
                                            <div className="space-y-2">
                                                {template.subtasks.map(
                                                    (subtask) => (
                                                        <SortableSubtaskRow
                                                            key={subtask.id}
                                                            subtask={subtask}
                                                            onEdit={
                                                                setEditingSubtask
                                                            }
                                                            onDelete={
                                                                setDeleteSubtaskId
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        </SortableContext>
                                    </DndContext>
                                )}

                            {/* Empty state */}
                            {(!template.subtasks ||
                                template.subtasks.length === 0) && (
                                <div className="border-border/50 flex flex-col items-center justify-center rounded-lg border border-dashed py-8">
                                    <ListTodo
                                        size={24}
                                        className="text-muted-foreground/50 mb-2"
                                    />
                                    <p className="text-muted-foreground text-sm">
                                        No subtasks defined yet.
                                    </p>
                                    <p className="text-muted-foreground/70 text-xs">
                                        Click &quot;Add Subtask&quot; to create
                                        one.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>

            {/* Delete subtask confirmation */}
            <AlertDialog
                open={!!deleteSubtaskId}
                onOpenChange={(open) => {
                    if (!open) setDeleteSubtaskId(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete this subtask?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This subtask
                            definition will be permanently removed from the
                            template.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteSubtask}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Add subtask modal */}
            {template && showAddForm && (
                <SubtemplateForm
                    open={showAddForm}
                    templateId={template.id}
                    onClose={() => setShowAddForm(false)}
                    onSaved={handleFormSaved}
                />
            )}

            {/* Edit subtask modal */}
            {template && editingSubtask && (
                <SubtemplateForm
                    open={!!editingSubtask}
                    templateId={template.id}
                    existingSubtask={editingSubtask}
                    onClose={() => setEditingSubtask(null)}
                    onSaved={handleFormSaved}
                />
            )}
        </Dialog>
    );
}
