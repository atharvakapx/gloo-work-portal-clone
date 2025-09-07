import { type GetAllExpensesApiResponse } from "@gloo-work-portal/api-types";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getRequestParams,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getAllExpensesOfUser } from "../../../functions/expense";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersExpensesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/users/:userId/expenses"
);

usersExpensesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const expenses = await getAllExpensesOfUser(params, {
            userId: c.req.param("userId"),
        });

        return c.json(
            getSuccessApiResponse(
                expenses,
                "User expenses fetched successfully!"
            ) satisfies GetAllExpensesApiResponse
        );
    }
);

export { usersExpensesRoutes };
