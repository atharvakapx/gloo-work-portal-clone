import type {
    CreateUserApiResponse,
    DeleteUserApiResponse,
    GetAllUsersApiResponse,
    GetSearchUsersApiResponse,
    GetUserByIdApiResponse,
    UpdateUserApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createUserSchema,
    updateUserSchema,
} from "@gloo-work-portal/validators/user";
import { Hono } from "hono";
import {
    createUser,
    deleteUser,
    getAllUsers,
    getUserById,
    searchUsersByName,
    updateUser,
} from "../../functions/user";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkIfUserHasAccessToResource,
} from "../../utils/auth";

const usersRoutes = new Hono<{ Variables: HonoVariables }>().basePath("/users");

usersRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.TEAM_DIRECTORY,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const users = await getAllUsers(params);

        return c.json(
            getSuccessApiResponse(
                users,
                "All users fetched successfully!"
            ) satisfies GetAllUsersApiResponse
        );
    }
);

usersRoutes.get("/search", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";
    const includeSelf = c.req.query("includeSelf") === "true";
    const user = c.get("user");

    const users = await searchUsersByName(q, user.id, { includeSelf });

    return c.json(
        getSuccessApiResponse(
            users,
            "Users fetched successfully"
        ) satisfies GetSearchUsersApiResponse
    );
});

usersRoutes.get("/:id", checkAuthOrRejectUnauthorized(), async (c) => {
    const { id } = c.req.param();
    const user = c.get("user");

    if (!checkIfUserHasAccessToResource({ user, resourceOwnerId: id })) {
        return c.json(
            getErrorApiResponse("You are not authorized to view this user!"),
            API_RESPONSE_STATUS_CODES.FORBIDDEN
        );
    }

    const userDetail = await getUserById(id);

    if (!userDetail) {
        return c.json(
            getErrorApiResponse("User not found!"),
            API_RESPONSE_STATUS_CODES.NOT_FOUND
        );
    }

    return c.json(
        getSuccessApiResponse(
            userDetail,
            "User fetched successfully!"
        ) satisfies GetUserByIdApiResponse
    );
});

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

usersRoutes.patch("/:id", checkAuthOrRejectUnauthorized(), async (c) => {
    const { id } = c.req.param();
    const user = c.get("user");

    if (!checkIfUserHasAccessToResource({ user, resourceOwnerId: id })) {
        return c.json(
            getErrorApiResponse("You are not authorized to update this user!"),
            API_RESPONSE_STATUS_CODES.FORBIDDEN
        );
    }

    const { data, error } = await validateReqBody(c.req, updateUserSchema);

    if (error) {
        return c.json(
            getErrorApiResponse(error),
            API_RESPONSE_STATUS_CODES.BAD_REQUEST
        );
    }

    const [, updateUserError] = await tryCatch(updateUser({ ...data, id }));

    if (updateUserError) {
        const errorMessage = getErrorMessage(updateUserError);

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
            { id },
            "User updated successfully!"
        ) satisfies UpdateUserApiResponse,
        API_RESPONSE_STATUS_CODES.CREATED
    );
});

usersRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        if (user.id === id) {
            return c.json(
                getErrorApiResponse("You cannot delete your own account."),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const [, deleteUserError] = await tryCatch(deleteUser(id));

        if (deleteUserError) {
            const errorMessage = getErrorMessage(deleteUserError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "User deleted successfully!"
            ) satisfies DeleteUserApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

export { usersRoutes };
