import type { TaskStatusValue } from "@gloo-work-portal/types/db";

export function getTaskStatusClass(status: TaskStatusValue): string {
    const statusClasses: Record<TaskStatusValue, string> = {
        new: "bg-blue-50 text-blue-800 border-blue-200",
        in_progress: "bg-yellow-50 text-yellow-800 border-yellow-200",
        for_review: "bg-purple-50 text-purple-800 border-purple-200",
        for_revision: "bg-orange-50 text-orange-800 border-orange-200",
        on_hold: "bg-gray-50 text-gray-800 border-gray-200",
        delayed: "bg-red-50 text-red-800 border-red-200",
        closed: "bg-green-50 text-green-800 border-green-200",
    };

    return statusClasses[status] || statusClasses.new;
}
