"use client";

import { CreateTask } from "@/components/tasks/create-task";
import { useTaskLogs } from "@/hooks/task-logs/useTaskLogs";
import { useTaskNotes } from "@/hooks/task-notes/useTaskNotes";
import { useTaskSubmissions } from "@/hooks/task-submissions/useTaskSubmissions";
import { useSession } from "@/lib/auth";
import type { Project, Task, TaskNote } from "@gloo-work-portal/api-types";
import {
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { useMemo, useState } from "react";
import { NoteDialog } from "./note-dialog";
import { NotesPanel } from "./notes-panel";
import { RequestResponseDialog } from "./request-response-dialog";
import { StatusTimeline } from "./status-timeline";
import { TaskSubmissionsPanel } from "./task-submissions-panel";

type ActivityFeedProps = {
    task: Task;
    project: Project;
};

export function ActivityFeed({ task, project }: ActivityFeedProps) {
    const { data: session } = useSession();
    const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
    const [selectedNote, setSelectedNote] = useState<TaskNote | null>(null);
    const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);

    const isExternalUser = useMemo(() => {
        const userProjectAccess = project.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType === PROJECT_ACCESS_TYPES.EXTERNAL;
    }, [project.team, session?.user.id]);

    const { data: logsResult, isLoading: logsLoading } = useTaskLogs(
        { taskId: task.id },
        Boolean(task.id)
    );
    const logs = logsResult?.logs ?? [];

    const { data: notesResult, isLoading: notesLoading } = useTaskNotes(
        { taskId: task.id },
        Boolean(task.id)
    );
    const notes = notesResult ?? [];

    const { data: submissionsResult, isLoading: submissionsLoading } =
        useTaskSubmissions({ taskId: task.id }, Boolean(task.id));
    const submissions = submissionsResult ?? [];

    const handleAddNote = () => {
        setSelectedNote(null);
        setIsNoteDialogOpen(true);
    };

    const handleEditNote = (note: TaskNote) => {
        setSelectedNote(note);
        setIsNoteDialogOpen(true);
    };

    return (
        <section className="h-full space-y-4 overflow-y-auto p-4">
            <div className="flex items-center justify-between">
                <h2 className="text-foreground text-lg font-semibold">
                    Activity
                </h2>
                {!isExternalUser && (
                    <CreateTask
                        projectId={task.projectId}
                        parentTaskId={task.id}
                        triggerText="Add Subtask"
                    />
                )}
            </div>

            <StatusTimeline logs={logs} isLoading={logsLoading} />

            <NotesPanel
                notes={notes}
                isLoading={notesLoading}
                onAddNote={handleAddNote}
                onEditNote={handleEditNote}
                taskId={task.id}
            />

            <TaskSubmissionsPanel
                submissions={submissions}
                isLoading={submissionsLoading}
                onAddSubmission={() => setIsRequestDialogOpen(true)}
                taskId={task.id}
                currentUserId={session?.user.id ?? ""}
                isAdmin={session?.user.type === USER_TYPES.ADMIN}
            />

            <NoteDialog
                open={isNoteDialogOpen}
                note={selectedNote}
                taskId={task.id}
                onClose={() => setIsNoteDialogOpen(false)}
            />

            <RequestResponseDialog
                open={isRequestDialogOpen}
                taskId={task.id}
                project={project}
                onClose={() => setIsRequestDialogOpen(false)}
            />
        </section>
    );
}
