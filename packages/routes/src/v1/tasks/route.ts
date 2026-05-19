import type {
    DeleteTaskApiResponse,
    DuplicateTaskApiResponse,
    GetSearchSubtasksApiResponse,
    GetTaskByIdApiResponse,
    UpdateTaskApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { updateTaskSchema } from "@gloo-work-portal/validators/task";
import { Hono } from "hono";
import {
    deleteTask,
    duplicateTask,
    getTaskById,
    isUserTaskAssignee,
    isUserTaskCreator,
    searchSubtasks,
    updateTask,
} from "../../functions/task";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkProjectAccess,
} from "../../utils/auth";

const tasksRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/tasks");

// Search subtasks (tasks with parentTaskId) across all projects - for template subtask selection
tasksRoutes.get(
    "/subtasks/search",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const q = c.req.query("q") ?? "";

        const [subtasks, searchError] = await tryCatch(searchSubtasks(q));

        if (searchError) {
            const errorMessage = getErrorMessage(searchError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                subtasks,
                "Subtasks fetched successfully!"
            ) satisfies GetSearchSubtasksApiResponse
        );
    }
);

/**
 * Update task - Access control:
 * - Manager: Can update any task in the project
 * - Team: Can only update tasks assigned to them
 * - External: Can only update status of tasks assigned to them
 */
tasksRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const id = c.req.param("id");
        const user = c.get("user");

        // First, get the task to check project access
        const existingTask = await getTaskById(id);

        if (!existingTask) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check project access
        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            existingTask.projectId
        );

        // Admin users bypass project-level checks
        const isAdmin = user.type === USER_TYPES.ADMIN;
        const effectiveAccessType = isAdmin
            ? PROJECT_ACCESS_TYPES.MANAGER
            : accessType;

        if (!isAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Check if user is an assignee of this task
        const isAssignee = await isUserTaskAssignee(id, user.id);

        // Team and External can only update tasks assigned to them
        if (
            effectiveAccessType !== PROJECT_ACCESS_TYPES.MANAGER &&
            !isAssignee
        ) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You can only update tasks assigned to you."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const { data, error } = await validateReqBody(c.req, updateTaskSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        // External users can only update status (not other fields)
        if (effectiveAccessType === PROJECT_ACCESS_TYPES.EXTERNAL) {
            const allowedFields = ["status"];
            const providedFields = Object.keys(data).filter(
                (key) => data[key as keyof typeof data] !== undefined
            );
            const hasDisallowedFields = providedFields.some(
                (field) => !allowedFields.includes(field)
            );

            if (hasDisallowedFields) {
                return c.json(
                    getErrorApiResponse(
                        "External users can only update task status."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        // Team users cannot modify assignees
        if (effectiveAccessType === PROJECT_ACCESS_TYPES.TEAM) {
            if (data.assignees !== undefined) {
                return c.json(
                    getErrorApiResponse(
                        "Team members cannot modify task assignees."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        const [, updateTaskError] = await tryCatch(
            updateTask({ ...data, id, userId: user.id })
        );

        if (updateTaskError) {
            const errorMessage = getErrorMessage(updateTaskError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        // Response mirrors GET visibility; the isAssignee guard above must stay
        // in sync so PATCH and GET return the same envelope for the same caller.
        const updatedTask = await getTaskById(id);

        if (!updatedTask) {
            return c.json(
                getErrorApiResponse("Task not found after update!"),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                updatedTask,
                "Task updated successfully!"
            ) satisfies UpdateTaskApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

/**
 * Get task by ID - Access control:
 * - Manager/Team: Can view any task in the project
 * - External: Can only view tasks assigned to them
 */
tasksRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const id = c.req.param("id");
        const user = c.get("user");

        const task = await getTaskById(id);

        if (!task) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check project access
        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            task.projectId
        );

        // Admin users bypass project-level checks
        const isAdmin = user.type === USER_TYPES.ADMIN;

        if (!isAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // External users can only view tasks assigned to them
        if (!isAdmin && accessType === PROJECT_ACCESS_TYPES.EXTERNAL) {
            const isAssignee = await isUserTaskAssignee(id, user.id);
            if (!isAssignee) {
                return c.json(
                    getErrorApiResponse(
                        "Unauthorized! You can only view tasks assigned to you."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        return c.json(
            getSuccessApiResponse(
                task,
                "Task fetched successfully!"
            ) satisfies GetTaskByIdApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

/**
 * Delete task (soft delete) - Access control:
 * - Admin: Can delete any task
 * - Creator: Can delete tasks they created
 */
tasksRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const id = c.req.param("id");
        const user = c.get("user");

        // First, get the task to check permissions
        const existingTask = await getTaskById(id);

        if (!existingTask) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check if user is admin, manager, or creator
        const isAdmin = user.type === USER_TYPES.ADMIN;
        const isCreator = await isUserTaskCreator(id, user.id);
        const { accessType } = await checkProjectAccess(
            user.id,
            existingTask.projectId
        );
        const isManager = accessType === PROJECT_ACCESS_TYPES.MANAGER;

        if (!isAdmin && !isManager && !isCreator) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! Only admins, managers, or the task creator can delete this task."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const [result, deleteError] = await tryCatch(deleteTask(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Task deleted successfully!"
            ) satisfies DeleteTaskApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

/**
 * Duplicate task - Creates a copy of the task (and optionally subtasks)
 * Access control:
 * - Manager/Admin: Can duplicate any task in the project
 * - Team: Can duplicate tasks assigned to them
 */
tasksRoutes.post(
    "/:id/duplicate",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const id = c.req.param("id");
        const user = c.get("user");

        const existingTask = await getTaskById(id);

        if (!existingTask) {
            return c.json(
                getErrorApiResponse("Task not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        // Check project access
        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            existingTask.projectId
        );

        const isAdmin = user.type === USER_TYPES.ADMIN;

        if (!isAdmin && !hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        // Team/External can only duplicate tasks assigned to them
        if (!isAdmin && accessType !== PROJECT_ACCESS_TYPES.MANAGER) {
            const isAssignee = await isUserTaskAssignee(id, user.id);
            if (!isAssignee) {
                return c.json(
                    getErrorApiResponse(
                        "Unauthorized! You can only duplicate tasks assigned to you."
                    ),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }
        }

        const body = await c.req.json<{ includeSubtasks?: boolean }>();

        const [result, duplicateError] = await tryCatch(
            duplicateTask({
                taskId: id,
                includeSubtasks: body.includeSubtasks ?? false,
                submittedBy: { id: user.id, name: user.name },
            })
        );

        if (duplicateError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(duplicateError)),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Task duplicated successfully!"
            ) satisfies DuplicateTaskApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { tasksRoutes };
