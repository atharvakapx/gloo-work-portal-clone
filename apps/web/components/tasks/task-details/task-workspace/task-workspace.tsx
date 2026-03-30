"use client";

import type { Project, Task } from "@gloo-work-portal/api-types";
import { AdditionalLinks } from "./additional-links";
import { TaskHeader } from "./task-header";
import { TaskInstructionsEditor } from "./task-instructions-editor";
import { TaskMetadata } from "./task-metadata";
import { TaskSubtasks } from "./task-subtasks";

type TaskWorkspaceProps = {
    task: Task;
    project: Project;
};

export function TaskWorkspace({ task, project }: TaskWorkspaceProps) {
    return (
        <div className="flex h-full flex-col overflow-hidden">
            <div className="border-border flex-1 overflow-y-auto border-r">
                <div className="space-y-6 p-6">
                    {/* Task Header - Project Name & Title */}
                    <TaskHeader task={task} project={project} />

                    {/* Task Metadata - Status, Assignees, Dates, Time */}
                    <TaskMetadata task={task} />

                    {/* Task Instructions - Rich Text Editor */}
                    <TaskInstructionsEditor task={task} project={project} />

                    {/* additional links */}
                    <AdditionalLinks task={task} />

                    {/* Subtasks Module */}
                    <TaskSubtasks task={task} project={project} />
                </div>
            </div>
        </div>
    );
}
