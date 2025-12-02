import type {
    CreateTaskNoteApiResponse,
    DeleteTaskNoteApiResponse,
    GetTaskNotesApiResponse,
    UpdateTaskNoteApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createTaskNoteSchema,
    updateTaskNoteSchema,
} from "@gloo-work-portal/validators/task-note";
import { Hono } from "hono";
import {
    createTaskNote,
    deleteTaskNote,
    getAllNotesOfTask,
    updateTaskNote,
} from "../../../functions/task-note";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const taskNotesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/tasks/:taskId/notes");

taskNotesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const taskId = c.req.param("taskId");

        const { data, error } = await validateReqBody(
            c.req,
            createTaskNoteSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [note, noteError] = await tryCatch(
            createTaskNote({
                ...data,
                taskId,
                createdBy: c.get("user").id,
            })
        );

        if (noteError) {
            const errorMessage = getErrorMessage(noteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                note,
                "Task note created successfully!"
            ) satisfies CreateTaskNoteApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

taskNotesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
    }),
    async (c) => {
        const taskId = c.req.param("taskId");

        const [notes, notesError] = await tryCatch(
            getAllNotesOfTask({ taskId })
        );

        if (notesError) {
            const errorMessage = getErrorMessage(notesError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                notes,
                "Task notes fetched successfully!"
            ) satisfies GetTaskNotesApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

taskNotesRoutes.patch(
    "/:noteId",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const noteId = c.req.param("noteId");

        const { data, error } = await validateReqBody(
            c.req,
            updateTaskNoteSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [note, noteError] = await tryCatch(
            updateTaskNote({
                ...data,
                id: noteId,
                userId: c.get("user").id,
            })
        );

        if (noteError) {
            const errorMessage = getErrorMessage(noteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                note,
                "Task note updated successfully!"
            ) satisfies UpdateTaskNoteApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

taskNotesRoutes.delete(
    "/:noteId",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PROJECT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const noteId = c.req.param("noteId");

        const [note, noteError] = await tryCatch(
            deleteTaskNote({
                id: noteId,
                userId: c.get("user").id,
            })
        );

        if (noteError) {
            const errorMessage = getErrorMessage(noteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                note,
                "Task note deleted successfully!"
            ) satisfies DeleteTaskNoteApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { taskNotesRoutes };
