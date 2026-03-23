"use client";

import { useProject } from "@/hooks/projects/useProject";
import { useProjectTasks } from "@/hooks/projects/useProjectTasks";
import { useUpdateTask } from "@/hooks/tasks/useUpdateTask";
import { useSession } from "@/lib/auth";
import { sortTasksByUrgencyAndDueDate } from "@/utils/task-sorting";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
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
import type { Task } from "@gloo-work-portal/api-types";
import { TASK_STATUS } from "@gloo-work-portal/constants/db";
import type { Filter } from "@gloo-work-portal/types/api";
import type { TaskStatusValue } from "@gloo-work-portal/types/db";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { Capitalize } from "@gloo-work-portal/utils/string";
import type { UpdateTaskSchema } from "@gloo-work-portal/validators/task";
import { useEffect, useMemo, useState } from "react";
import TaskCard from "./task-card";
import TaskColumn from "./task-column";

type RenderTasksProps = {
    projectId: string;
    filter?: Filter;
};

export function RenderTasks({ projectId, filter }: RenderTasksProps) {
    const { data: session } = useSession();
    const { data: project } = useProject(projectId);
    const { data, isLoading, isError } = useProjectTasks({
        projectId,
        noPagination: true,
        filter,
    });

    const [tasks, setTasks] = useState<Task[]>([]);
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const { mutateAsync } = useUpdateTask();

    const isAdmin = session?.user.type === USER_TYPES.ADMIN;

    const userAccessType = useMemo(() => {
        const userProjectAccess = project?.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType;
    }, [project?.team, session?.user.id]);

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
            setTasks(data.tasks);
        }
    }, [data]);

    if (isLoading) return <PageLoading />;
    if (isError) return <PageError />;
    if (!tasks) return null;

    // Group tasks by status
    const statusGroups = Object.entries(TASK_STATUS).map(([key, value]) => ({
        key,
        label: Capitalize(value),
        tasks: sortTasksByUrgencyAndDueDate(
            tasks.filter((task) => task.status === value)
        ),
    }));

    function handleDragStart(event: DragStartEvent) {
        const { active } = event;
        const draggedTask = tasks.find((task) => task.id === active.id);
        setActiveTask(draggedTask || null);
    }

    async function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        // Clear the active task
        setActiveTask(null);

        //👇🏻 no reaction if it is not over a column
        if (!over) return;

        const taskId = active.id as string;
        const newStatus = over.id as TaskStatusValue;

        // Find the task to check current status
        const currentTask = tasks.find((task) => task.id === taskId);
        if (!currentTask || currentTask.status === newStatus) return;

        // Store previous state for rollback
        const prevTasks = [...tasks];

        // Optimistically update UI
        setTasks((prevTasks) =>
            prevTasks.map((task) =>
                task.id === taskId ? { ...task, status: newStatus } : task
            )
        );

        // Update backend with rollback on failure
        updateTaskStatusHandler({
            id: taskId,
            status: newStatus,
            onFailed: () => setTasks(prevTasks),
        });
    }

    async function updateTaskStatusHandler({
        id,
        status,
        onFailed,
    }: {
        id: string;
        status: TaskStatusValue;
        onFailed?: () => void;
    }) {
        const toast = new ToastNotification("update-task-status");

        try {
            const payload: Partial<UpdateTaskSchema> & { id: string } = {
                id,
                status,
            };

            toast.loading("Updating task status");

            const response = await mutateAsync(payload);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Task status updated successfully!");
        } catch (error) {
            toast.error("Failed to update task", {
                description: getErrorMessage(error),
            });
            onFailed?.();
        }
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="flex h-[70vh] gap-8 pr-8">
                {statusGroups.map(({ key, label, tasks }) => (
                    <TaskColumn
                        key={key}
                        id={TASK_STATUS[key as keyof typeof TASK_STATUS]}
                        title={label}
                        tasks={tasks}
                        userAccessType={userAccessType}
                        currentUserId={session?.user.id}
                        isAdmin={isAdmin}
                    />
                ))}
            </div>

            <DragOverlay>
                {activeTask ? (
                    <div className="cursor-grabbing">
                        <TaskCard task={activeTask} isDragOverlay={true} />
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}
