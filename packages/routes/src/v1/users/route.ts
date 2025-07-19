import type {
    CreateUserApiResponse,
    GetAllExpensesApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getPaginationParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import { createUserSchema } from "@gloo-work-portal/validators/user";
import { Hono } from "hono";
import { getAllExpenses } from "../../functions/expense";
import { createUser } from "../../functions/user";
import type { HonoVariables } from "../../types";
import { checkAuthOrRejectUnauthorized } from "../../utils/auth";

const usersRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/users");

usersRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const paginationParams = getPaginationParams(c.req);

        const expenses = await getAllExpenses(paginationParams);

        return c.json(
            getSuccessApiResponse(
                expenses,
                "All expenses fetched successfully!"
            ) satisfies GetAllExpensesApiResponse
        );
    }
);

usersRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const { data, error } = await validateReqBody(c.req, createUserSchema);

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [user, createUserError] = await tryCatch(createUser(data));

        if (createUserError) {
            const errorMessage = getErrorMessage(createUserError);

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
                user,
                "User created successfully!"
            ) satisfies CreateUserApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { usersRoutes };
