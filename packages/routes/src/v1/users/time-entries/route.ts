import {
    type GetAllTimeEntriesApiResponse,
    type GetUserTasksForTimeManagerApiResponse,
} from "@gloo-work-portal/api-types";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getUserTasksForTimeManager } from "../../../functions/task";
import { getAllTimeEntriesOfUser } from "../../../functions/time-entry";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersTimeEntriesRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/users/:userId/time-entries");

usersTimeEntriesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: [APPS.TIME_MANAGER, APPS.DASHBOARD],
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const entries = await getAllTimeEntriesOfUser(params, {
            userId: c.req.param("userId"),
        });

        return c.json(
            getSuccessApiResponse(
                entries,
                "Time entries fetched successfully!"
            ) satisfies GetAllTimeEntriesApiResponse
        );
    }
);

usersTimeEntriesRoutes.get(
    "/tasks",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TIME_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const startDate = c.req.query("startDate");
        const dueDatePeriod = c.req.query("dueDatePeriod") as
            | "this-week"
            | "this-month"
            | "next-month"
            | "overdue"
            | "this-year"
            | undefined;

        // Default to the time-manager landing window when no filter is supplied.
        const effectiveDueDatePeriod =
            !startDate && !dueDatePeriod ? "this-week" : dueDatePeriod;

        const tasks = await getUserTasksForTimeManager({
            userId: c.req.param("userId"),
            startDate,
            dueDatePeriod: effectiveDueDatePeriod,
        });

        return c.json(
            getSuccessApiResponse(
                tasks,
                "User tasks fetched successfully!"
            ) satisfies GetUserTasksForTimeManagerApiResponse
        );
    }
);

export { usersTimeEntriesRoutes };
