"use client";

import { useDeleteTask } from "@/hooks/tasks/useDeleteTask";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { estimatedHoursToMinutes, formatMinutesToLabel } from "@/lib/date-time";
import { hasAppAccess } from "@/lib/mapAppAccesses";
import type { Project, Task } from "@gloo-work-portal/api-types";
import {
    APPS,
    APP_ACCESS_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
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
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@gloo-work-portal/ui/components/breadcrumb";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { getErrorMessage } from "@gloo-work-portal/utils/general";
import { AlertTriangle, Clock, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TaskStatusDropdown } from "../../task-status-dropdown";
import { UpdateTask } from "../../update-task";

type TaskHeaderProps = {
    task: Task;
    project: Project;
};

export function TaskHeader({ task, project }: TaskHeaderProps) {
    const router = useRouter();
    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);
    const [isUpdateTaskOpen, setIsUpdateTaskOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const { mutateAsync: deleteTask, isPending: isDeleting } = useDeleteTask();

    const isAdmin = session?.user.type === USER_TYPES.ADMIN;
    const isCreator = task.createdBy.id === session?.user.id;
    const isManager = useMemo(() => {
        const userProjectAccess = project.team?.find(
            (member) => member.user.id === session?.user.id
        );
        return userProjectAccess?.accessType === PROJECT_ACCESS_TYPES.MANAGER;
    }, [project.team, session?.user.id]);

    // Admin, Manager, or Creator can delete
    const canDelete = isAdmin || isManager || isCreator;

    const canEdit = useMemo(() => {
        const hasAppPermission = hasAppAccess({
            user,
            app: APPS.PROJECT_MANAGER,
            requiredAccessType: APP_ACCESS_TYPES.USER,
        });

        if (!hasAppPermission) return false;

        // Admin users can always edit
        if (session?.user.type === USER_TYPES.ADMIN) return true;

        // Check user's project access type
        const userProjectAccess = project.team?.find(
            (member) => member.user.id === session?.user.id
        );
        const accessType = userProjectAccess?.accessType;

        // External users cannot edit
        if (accessType === PROJECT_ACCESS_TYPES.EXTERNAL) return false;

        // Managers can edit all tasks
        if (accessType === PROJECT_ACCESS_TYPES.MANAGER) return true;

        // Team members can only edit tasks assigned to them
        if (accessType === PROJECT_ACCESS_TYPES.TEAM) {
            const isAssignedToTask = task.assignees?.some(
                (assignee) => assignee.id === session?.user.id
            );
            return isAssignedToTask;
        }

        return false;
    }, [
        user,
        project.team,
        session?.user.id,
        session?.user.type,
        task.assignees,
    ]);

    async function handleDelete() {
        const toast = new ToastNotification("delete-task");
        try {
            toast.loading("Deleting task...");
            const response = await deleteTask(task.id);

            if (!response.success) {
                throw new Error(response.message);
            }

            toast.success("Task deleted successfully!");
            setIsDeleteDialogOpen(false);
            // Navigate back to project detail page
            router.push(`/dashboard/projects/${task.projectId}`);
        } catch (error) {
            toast.error("Failed to delete task", {
                description: getErrorMessage(error),
            });
        }
    }

    const estimatedMinutes = estimatedHoursToMinutes(task.estimatedHours);

    return (
        <div className="space-y-4">
            {/* breadcrumb navigation */}
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink href="/dashboard/projects">
                            Projects
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink
                            href={`/dashboard/projects/${task.projectId}`}
                            className="max-w-40 truncate"
                        >
                            {project.title}
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink
                            href={`/dashboard/projects/${task.projectId}/tasks`}
                        >
                            Tasks
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage className="max-w-40 truncate">
                            {task.title}
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>

            {/* TITLES */}
            <div className="space-y-3">
                {/* Project Name */}
                <h1 className="text-muted-foreground text-2xl font-semibold leading-tight">
                    {project.title}
                </h1>

                {/* Task Title with Edit and Delete Buttons */}
                <div className="flex items-start justify-between gap-4">
                    <h2 className="text-foreground flex-1 break-words text-3xl font-bold leading-tight">
                        {task.title}
                    </h2>
                    <div className="flex flex-shrink-0 items-center gap-2">
                        {canEdit && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsUpdateTaskOpen(true)}
                                className="h-8 gap-2"
                            >
                                <Pencil size={14} />
                                Edit Task
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsDeleteDialogOpen(true)}
                                className="text-destructive hover:bg-destructive/10 h-8 gap-2"
                            >
                                <Trash2 size={14} />
                                Delete
                            </Button>
                        )}
                    </div>
                </div>

                {/* Quick Info Bar - Status, Estimated Time, Urgent */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* Status Dropdown */}
                    <TaskStatusDropdown
                        taskId={task.id}
                        currentStatus={task.status}
                    />

                    {/* Estimated Time */}
                    <div className="bg-muted/60 text-muted-foreground flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
                        <Clock size={14} />
                        Est:{" "}
                        {formatMinutesToLabel(estimatedMinutes) ||
                            "No estimate"}
                    </div>

                    {/* Urgent Badge */}
                    {task.isUrgent && (
                        <span className="bg-destructive/20 text-destructive border-destructive/30 dark:bg-destructive/10 dark:text-destructive-foreground dark:border-destructive flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold">
                            <AlertTriangle size={14} />
                            URGENT
                        </span>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {canEdit && (
                <UpdateTask
                    open={isUpdateTaskOpen}
                    setOpen={setIsUpdateTaskOpen}
                    defaultData={task}
                />
            )}

            {/* Delete Confirmation Dialog */}
            {canDelete && (
                <AlertDialog
                    open={isDeleteDialogOpen}
                    onOpenChange={setIsDeleteDialogOpen}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete Task</AlertDialogTitle>
                            <AlertDialogDescription>
                                Are you sure you want to delete &quot;
                                {task.title}&quot;? This action cannot be
                                undone. All associated time entries will also be
                                cancelled.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeleting}>
                                Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
