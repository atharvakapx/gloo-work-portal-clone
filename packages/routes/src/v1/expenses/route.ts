import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getPaginationParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { createExpenseSchema } from "@gloo-work-portal/validators/expense";
import { Hono } from "hono";
import {
    createExpense,
    getAllExpenses,
    getExpenseById,
} from "../../functions/expense";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const expensesRoutes = new Hono<{ Variables: HonoVariables }>();

expensesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const paginationParams = getPaginationParams(c.req);

        const data = await getAllExpenses(paginationParams);

        return c.json(
            getSuccessApiResponse(data, "All expenses fetched successfully!")
        );
    }
);

expensesRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const expense = await getExpenseById(id);

        return c.json(
            getSuccessApiResponse(expense, "Expense fetched successfully!")
        );
    }
);

expensesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createExpenseSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        console.log("data-----", data);

        const expense = await createExpense({
            ...data,
            submittedBy: user.id,
        });

        return c.json(
            getSuccessApiResponse(expense, "Expense created successfully!"),
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { expensesRoutes };
