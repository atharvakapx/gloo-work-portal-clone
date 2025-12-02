import type { Task } from "@gloo-work-portal/api-types";

/**
 * Sort tasks within a status bucket by urgency and upcoming due dates.
 * Urgent tasks always show first. Within urgent/non-urgent groups, tasks with
 * the closest due date appear first, and remaining ties fall back to creation time.
 */
export function sortTasksByUrgencyAndDueDate(taskList: Task[]) {
    return [...taskList].sort((taskA, taskB) => {
        const aIsUrgent = Boolean(taskA.isUrgent);
        const bIsUrgent = Boolean(taskB.isUrgent);

        if (aIsUrgent !== bIsUrgent) {
            return aIsUrgent ? -1 : 1;
        }

        const aDueDate = taskA.dueDate
            ? new Date(taskA.dueDate).getTime()
            : Number.POSITIVE_INFINITY;
        const bDueDate = taskB.dueDate
            ? new Date(taskB.dueDate).getTime()
            : Number.POSITIVE_INFINITY;

        if (aDueDate !== bDueDate) {
            return aDueDate - bDueDate;
        }

        const aCreated = new Date(taskA.createdAt).getTime();
        const bCreated = new Date(taskB.createdAt).getTime();

        return aCreated - bCreated;
    });
}
