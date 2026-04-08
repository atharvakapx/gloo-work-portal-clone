"use client";

import { GlassCard } from "@/components/ui/glass/glass-card";
import { useDeleteTemplateSubtask } from "@/hooks/task-templates/useDeleteTemplateSubtask";
import { useTaskTemplate } from "@/hooks/task-templates/useTaskTemplate";
import type { TemplateSubtask } from "@gloo-work-portal/api-types";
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
import DOMPurify from "dompurify";
import {
    Clock,
    ExternalLink,
    ListTodo,
    Pencil,
    Plus,
    Tag,
    Trash2,
    Users,
} from "lucide-react";
import { useState } from "react";
import { SubtemplateForm } from "./subtemplate-form";

type Props = {
    open: boolean;
    templateId: string;
    setOpen: (open: boolean) => void;
};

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

    // Content is admin-authored from TipTap editor and sanitized with DOMPurify
    const sanitizedDescription = template?.description
        ? DOMPurify.sanitize(template.description)
        : "";

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent
                className="sm:max-w-2xl"
                onPointerDownOutside={(e) => e.stopPropagation()}
                onInteractOutside={(e) => e.stopPropagation()}
            >
                <DialogHeader>
                    <DialogTitle className="text-xl font-semibold">
                        Template Details
                    </DialogTitle>
                </DialogHeader>

                {isLoading || !template ? (
                    <PageLoading />
                ) : (
                    <div className="flex flex-col gap-5 pt-2">
                        {/* Name */}
                        <div>
                            <h3 className="text-lg font-semibold">
                                {template.name}
                            </h3>
                        </div>

                        {/* Category */}
                        <div className="flex items-center gap-2">
                            <Tag
                                size={14}
                                className="text-muted-foreground shrink-0"
                            />
                            <span className="text-muted-foreground text-sm">
                                Category:
                            </span>
                            <Badge variant="secondary">
                                {template.category.name}
                            </Badge>
                        </div>

                        {/* Client */}
                        {template.client?.name && (
                            <div className="flex items-center gap-2">
                                <span className="text-muted-foreground text-sm">
                                    Client:
                                </span>
                                <span className="text-sm font-medium">
                                    {template.client.name}
                                </span>
                            </div>
                        )}

                        {/* Estimated Duration */}
                        {template.estimatedHours && (
                            <div className="flex items-center gap-2">
                                <Clock
                                    size={14}
                                    className="text-muted-foreground shrink-0"
                                />
                                <span className="text-muted-foreground text-sm">
                                    Estimated Duration:
                                </span>
                                <span className="text-sm font-medium">
                                    {formatHours(template.estimatedHours)}
                                </span>
                            </div>
                        )}

                        {/* Assignees */}
                        {template.assignees &&
                            template.assignees.length > 0 && (
                                <div className="flex items-start gap-2">
                                    <Users
                                        size={14}
                                        className="text-muted-foreground mt-0.5 shrink-0"
                                    />
                                    <div>
                                        <span className="text-muted-foreground text-sm">
                                            Assignees:
                                        </span>
                                        <div className="mt-1 flex flex-wrap gap-1.5">
                                            {template.assignees.map(
                                                (assignee) => (
                                                    <Badge
                                                        key={assignee.id}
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

                        {/* Description */}
                        {sanitizedDescription && (
                            <div className="flex flex-col gap-2">
                                <span className="text-muted-foreground text-sm font-medium">
                                    Description
                                </span>
                                <div
                                    className="tiptap prose prose-sm dark:prose-invert border-border max-h-60 overflow-auto rounded-md border p-3"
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
                                    <span className="text-muted-foreground text-sm font-medium">
                                        Additional Links
                                    </span>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {template.additionalLinks.map(
                                            (link, index) => (
                                                <GlassCard
                                                    key={index}
                                                    className="p-4"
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
                                                        className="text-primary flex items-start gap-2 hover:underline"
                                                    >
                                                        <ExternalLink
                                                            size={16}
                                                            className="shrink-0"
                                                        />
                                                        <span className="wrap-break-words">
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
                                        size={14}
                                        className="text-muted-foreground shrink-0"
                                    />
                                    <span className="text-muted-foreground text-sm font-medium">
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
                                    <div className="space-y-2">
                                        {template.subtasks.map((subtask) => (
                                            <div
                                                key={subtask.id}
                                                className="border-border group rounded-md border p-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-medium">
                                                            {subtask.title}
                                                        </p>
                                                        {subtask.description && (
                                                            <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                                                                {subtask.description.replace(
                                                                    /<[^>]*>/g,
                                                                    ""
                                                                )}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="flex shrink-0 items-center gap-1">
                                                        {subtask.estimatedHours && (
                                                            <span className="text-muted-foreground mr-2 text-xs">
                                                                {formatHours(
                                                                    subtask.estimatedHours
                                                                )}
                                                            </span>
                                                        )}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-7 opacity-0 group-hover:opacity-100"
                                                            onClick={() =>
                                                                setEditingSubtask(
                                                                    subtask
                                                                )
                                                            }
                                                        >
                                                            <Pencil className="size-3.5" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="text-destructive size-7 opacity-0 group-hover:opacity-100"
                                                            onClick={() =>
                                                                setDeleteSubtaskId(
                                                                    subtask.id
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                {subtask.assignees &&
                                                    subtask.assignees.length >
                                                        0 && (
                                                        <div className="mt-2 flex flex-wrap gap-1">
                                                            {subtask.assignees.map(
                                                                (assignee) => (
                                                                    <Badge
                                                                        key={
                                                                            assignee.id
                                                                        }
                                                                        variant="outline"
                                                                        className="text-xs"
                                                                    >
                                                                        {
                                                                            assignee.name
                                                                        }
                                                                    </Badge>
                                                                )
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                            {/* Empty state */}
                            {(!template.subtasks ||
                                template.subtasks.length === 0) && (
                                <p className="text-muted-foreground text-sm">
                                    No subtasks defined. Click &quot;Add
                                    Subtask&quot; to create one.
                                </p>
                            )}
                        </div>

                        {/* Created By */}
                        <div className="border-border text-muted-foreground border-t pt-3 text-xs">
                            Created by {template.createdBy.name}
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
