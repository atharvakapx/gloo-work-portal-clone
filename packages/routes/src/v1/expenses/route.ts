import {
    type CreateExpenseApiResponse,
    type DeleteExpenseApiResponse,
    type GetAllExpensesApiResponse,
    type GetExpenseByIdApiResponse,
    type UpdateExpenseApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APPS,
    APP_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createExpenseSchema } from "@gloo-work-portal/validators/expense";
import { Hono } from "hono";
import {
    createExpense,
    deleteExpense,
    getAllExpenses,
    getExpenseById,
    markExpenseAsPaid,
} from "../../functions/expense";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkIfUserHasAccessToResource,
} from "../../utils/auth";

const expensesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/expenses"
);

/**
 * GET /expenses
 *
 * Retrieves all expenses with pagination support.
 *
 * @route GET /expenses
 * @access Admin only
 * @auth Required
 * @app SUBMIT_EXPENSE_FORM
 *
 * @query {number} [page=1] - Page number for pagination
 * @query {number} [limit=10] - Number of items per page
 *
 * @returns {Object} 200 - Success response with expenses list
 * @returns {Array} expenses - Array of expense objects
 * @returns {Object} pagination - Pagination metadata
 * @returns {number} pagination.page - Current page number
 * @returns {number} pagination.limit - Items per page
 * @returns {number} pagination.total - Total number of expenses
 * @returns {number} pagination.totalPages - Total number of pages
 *
 */
expensesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const paginationParams = getRequestParams(c.req);

        const expenses = await getAllExpenses(paginationParams);

        return c.json(
            getSuccessApiResponse(
                expenses,
                "All expenses fetched successfully!"
            ) satisfies GetAllExpensesApiResponse
        );
    }
);

/**
 * GET /expenses/:id
 *
 * Retrieves a specific expense by ID with authorization checks.
 *
 * @route GET /expenses/:id
 * @access User can view their own expenses, Admin can view all
 * @auth Required
 * @app SUBMIT_EXPENSE_FORM
 *
 * @param {string} id - The expense ID
 *
 * @returns {Object} 200 - Success response with expense details
 * @returns {string} id - Expense ID
 * @returns {string} submittedBy - ID of user who submitted the expense
 * @returns {number} amount - Expense amount
 * @returns {string} description - Expense description
 * @returns {string} category - Expense category
 * @returns {string} date - Expense date
 * @returns {string} [receiptUrl] - Receipt file URL
 * @returns {string} status - Expense status
 *
 * @returns {Object} 404 - Expense not found
 * @returns {Object} 403 - User not authorized to view this expense
 */
expensesRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const expense = await getExpenseById(id);

        if (!expense) {
            return c.json(
                getErrorApiResponse("Expense not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        if (
            expense.submittedBy &&
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: expense.submittedBy.id,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this expense!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        return c.json(
            getSuccessApiResponse(
                expense,
                "Expense fetched successfully!"
            ) satisfies GetExpenseByIdApiResponse
        );
    }
);

/**
 * POST /expenses
 *
 * Creates a new expense submission.
 *
 * @route POST /expenses
 * @access Authenticated users with app access
 * @auth Required
 * @app SUBMIT_EXPENSE_FORM
 *
 * @body {Object} expense - Expense data
 * @body {number} expense.amount - Expense amount (required)
 * @body {string} expense.description - Expense description (required)
 * @body {string} expense.category - Expense category (required)
 * @body {string} expense.date - Expense date in ISO format (required)
 * @body {string} expense.projectId - Project ID (required)
 * @body {string} [expense.receiptFileId] - Receipt file upload ID (optional)
 *
 * @returns {Object} 201 - Success response with created expense
 * @returns {string} id - Created expense ID
 * @returns {string} submittedBy - ID of user who submitted the expense
 * @returns {number} amount - Expense amount
 * @returns {string} description - Expense description
 * @returns {string} category - Expense category
 * @returns {string} date - Expense date
 * @returns {string} [receiptUrl] - Receipt file URL if uploaded
 * @returns {string} status - Expense status (default: "pending")
 *
 * @returns {Object} 400 - Bad request (validation error or file not uploaded)
 * @returns {Object} 500 - Internal server error
 */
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
            getSuccessApiResponse(
                expense,
                "Expense created successfully!"
            ) satisfies CreateExpenseApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

expensesRoutes.patch(
    "/:id/mark-as-paid",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.SUBMIT_EXPENSE_FORM,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [expense, markExpenseAsPaidError] = await tryCatch(
            markExpenseAsPaid(id)
        );

        if (markExpenseAsPaidError) {
            const errorMessage = getErrorMessage(markExpenseAsPaidError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                expense,
                "Expense marked as paid successfully!"
            ) satisfies UpdateExpenseApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

/**
 * DELETE /expenses/:id
 *
 * Soft deletes an expense and its items.
 *
 * @route DELETE /expenses/:id
 * @access Admin only
 * @auth Required
 *
 * @param {string} id - The expense ID
 *
 * @returns {Object} 200 - Success response with deleted expense ID
 * @returns {Object} 404 - Expense not found
 * @returns {Object} 403 - Not authorized (non-Admin)
 */
expensesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const [result, deleteExpenseError] = await tryCatch(
            deleteExpense(id, user.id)
        );

        if (deleteExpenseError) {
            const errorMessage = getErrorMessage(deleteExpenseError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Expense deleted successfully!"
            ) satisfies DeleteExpenseApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { expensesRoutes };
