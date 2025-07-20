import { type GetDecryptedPasswordApiResponse } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APP_ACCESS_TYPES, APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
} from "@gloo-work-portal/utils/api";
import { Hono } from "hono";
import { getDecryptedPassword } from "../../../functions/password";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const usersExpensesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/passwords/:passwordId/decrypt"
);

usersExpensesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const passwordId = c.req.param("passwordId");

        const password = await getDecryptedPassword(passwordId);

        if (!password) {
            return c.json(
                getErrorApiResponse("Password not found!!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                { password },
                "Decrypted password fetched successfully!"
            ) satisfies GetDecryptedPasswordApiResponse
        );
    }
);

export { usersExpensesRoutes };
