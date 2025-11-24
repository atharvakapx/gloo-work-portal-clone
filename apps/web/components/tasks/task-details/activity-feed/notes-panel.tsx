"use client";

import { GlassCard } from "@/components/ui/glass";
import { useDeleteTaskNote } from "@/hooks/task-notes/useDeleteTaskNote";
import type { TaskNote } from "@gloo-work-portal/api-types";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@gloo-work-portal/ui/components/dropdown-menu";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { formatTimeAgo } from "@gloo-work-portal/utils/date";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import DOMPurify from "dompurify";
import { Loader2, MessageSquarePlus, MoreHorizontal } from "lucide-react";
import { useMemo } from "react";

type NotesPanelProps = {
    notes: TaskNote[];
    isLoading: boolean;
    onAddNote: () => void;
    onEditNote: (note: TaskNote) => void;
    taskId: string;
};

const SCROLL_AREA =
    "max-h-60 overflow-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

export function NotesPanel({
    notes,
    isLoading,
    onAddNote,
    onEditNote,
    taskId,
}: NotesPanelProps) {
    const { mutateAsync: deleteNote, isPending: deletingNote } =
        useDeleteTaskNote();

    const handleDelete = async (noteId: string) => {
        const toast = new ToastNotification("delete-task-note");

        try {
            toast.loading("Deleting note");
            const response = await deleteNote({ noteId, taskId });

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Note deleted");
        } catch (error) {
            toast.error("Unable to delete note", {
                description: getErrorMessage(error),
            });
        }
    };

    return (
        <GlassCard className="space-y-5">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-foreground text-lg font-semibold">Notes</h3>
                <Button onClick={onAddNote} size="sm">
                    <MessageSquarePlus className="mr-2 size-4" />
                    Add Note
                </Button>
            </div>

            <div className={`space-y-4 ${SCROLL_AREA}`}>
                {isLoading ? (
                    <NotesSkeleton />
                ) : notes.length ? (
                    notes.map((note) => (
                        <NoteCard
                            key={note.id}
                            note={note}
                            isDeleting={deletingNote}
                            onEdit={() => onEditNote(note)}
                            onDelete={() => handleDelete(note.id)}
                        />
                    ))
                ) : (
                    <EmptyNotesState />
                )}
            </div>
        </GlassCard>
    );
}

function NotesSkeleton() {
    return (
        <>
            {Array.from({ length: 3 }).map((_, index) => (
                <div
                    key={`note-skeleton-${index}`}
                    className="border-border/50 space-y-2 rounded-2xl border p-4"
                >
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                </div>
            ))}
        </>
    );
}

function NoteCard({
    note,
    onEdit,
    onDelete,
    isDeleting,
}: {
    note: TaskNote;
    onEdit: () => void;
    onDelete: () => void;
    isDeleting: boolean;
}) {
    const sanitized = useMemo(
        () => ({ __html: DOMPurify.sanitize(note.content) }),
        [note.content]
    );

    return (
        <article className="border-border/60 bg-card/60 group rounded-2xl border p-4 shadow-sm backdrop-blur">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-foreground text-sm font-semibold">
                        {note.createdBy.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        {formatTimeAgo(note.createdAt)}
                    </p>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                        >
                            <MoreHorizontal className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={onEdit}>
                            Edit note
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onClick={onDelete}
                            className="text-destructive"
                            disabled={isDeleting}
                        >
                            {isDeleting && (
                                <Loader2 className="mr-2 size-3 animate-spin" />
                            )}
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div
                className="prose prose-sm text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-a:text-primary dark:prose-invert mt-3 max-w-none"
                dangerouslySetInnerHTML={sanitized}
            />
        </article>
    );
}

function EmptyNotesState() {
    return (
        <div className="border-border text-muted-foreground rounded-2xl border border-dashed p-6 text-center text-sm">
            Start the conversation. Every note is time stamped and visible to
            the entire project team.
        </div>
    );
}
