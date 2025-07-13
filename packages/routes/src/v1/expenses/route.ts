import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getPaginationParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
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

        const [expense, createExpenseError] = await tryCatch(
            createExpense({
                ...data,
                submittedBy: user.id,
            })
        );

        if (createExpenseError) {
            const errorMessage = getErrorMessage(createExpenseError);

            if (errorMessage.includes("Upload not found!")) {
                return c.json(
                    getErrorApiResponse("File not uploaded!"),
                    API_RESPONSE_STATUS_CODES.BAD_REQUEST
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(expense, "Expense created successfully!"),
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { expensesRoutes };
