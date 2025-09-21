import type {
    CreatePasswordApiResponse,
    DeletePasswordApiResponse,
    GetAllPasswordsApiResponse,
    GetDecryptedPasswordApiResponse,
    GetPasswordByIdApiResponse,
    UpdatePasswordApiResponse,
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
import {
    createPasswordSchema,
    updatePasswordSchema,
} from "@gloo-work-portal/validators/password";
import { Hono } from "hono";
import {
    createPassword,
    deletePassword,
    getAllPasswords,
    getDecryptedPassword,
    getPasswordById,
    updatePassword,
} from "../../functions/password";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkIfUserHasAccessToResource,
} from "../../utils/auth";

const passwordsRoutes = new Hono<{
    Variables: HonoVariables;
}>().basePath("/passwords");

passwordsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const passwords = await getAllPasswords(params);

        if (!passwords) {
            return c.json(
                getErrorApiResponse("Passwords not found!!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                passwords,
                "All passwords fetched successfully!"
            ) satisfies GetAllPasswordsApiResponse
        );
    }
);

passwordsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const password = await getPasswordById(id, user.id);

        if (!password) {
            return c.json(
                getErrorApiResponse("Password not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        if (
            password.createdBy &&
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: password.createdBy.id,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to access this password!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        return c.json(
            getSuccessApiResponse(
                password,
                "Password fetched successfully!"
            ) satisfies GetPasswordByIdApiResponse
        );
    }
);

passwordsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updatePasswordSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [password, updatePasswordError] = await tryCatch(
            updatePassword({ ...data, id })
        );

        if (updatePasswordError) {
            const errorMessage = getErrorMessage(updatePasswordError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id: password },
                "Password updated successfully!"
            ) satisfies UpdatePasswordApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

passwordsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createPasswordSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [password, createPasswordError] = await tryCatch(
            createPassword({ ...data, createdBy: user.id })
        );

        if (createPasswordError) {
            const errorMessage = getErrorMessage(createPasswordError);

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
                password,
                "Password created successfully!"
            ) satisfies CreatePasswordApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

passwordsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const [, deletePasswordError] = await tryCatch(
            deletePassword({
                id,
                userId: user.id,
                isAdmin: user.type === USER_TYPES.ADMIN,
            })
        );

        if (deletePasswordError) {
            const errorMessage = getErrorMessage(deletePasswordError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Password deleted successfully!"
            ) satisfies DeletePasswordApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

passwordsRoutes.get(
    "/:id/decrypt",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.PASSWORD_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN, APP_ACCESS_TYPES.USER],
    }),
    async (c) => {
        const id = c.req.param("id");
        const user = c.get("user");

        const password = await getDecryptedPassword(id, user.id);

        if (!password) {
            return c.json(
                getErrorApiResponse("Password not found!!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                { password },
                "Password fetched successfully!"
            ) satisfies GetDecryptedPasswordApiResponse
        );
    }
);

export { passwordsRoutes };
