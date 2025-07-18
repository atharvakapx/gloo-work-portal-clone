import type { AuthUser } from "@gloo-work-portal/auth";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APP_ACCESS_TYPES, USER_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { appAccessTable } from "@gloo-work-portal/db/schemas";
import type {
    AppAccessTypeValue,
    AppValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import { getErrorApiResponse } from "@gloo-work-portal/utils/api";
import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { HonoVariables } from "../types";

// * If no allowedRoles are provided, all authenticated users get access.
export const checkAuthOrRejectUnauthorized = ({
    allowedRoles,
}: { allowedRoles?: UserTypeValue[] } = {}) =>
    createMiddleware(async (c: Context<{ Variables: HonoVariables }>, next) => {
        const session = c.get("session");
        const user = c.get("user");

        console.log("C=> ", c);

        console.log({ session });
        console.log({ user });

        if (!session || !user) {
            return c.json(
                getErrorApiResponse("Unauthorized! Please login."),
                API_RESPONSE_STATUS_CODES.UNAUTHORIZED
            );
        }

        if (
            allowedRoles &&
            !allowedRoles.includes(user.type as UserTypeValue)
        ) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You are not allowed to access this resource."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        return next();
    });

/**
 * @description
 * Middleware to check if a user has access to a specific app.
 * It also checks if the user is trying to access a resource that belongs to them.
 *
 * It checks for the following in order:
 * 1. If the user is authenticated.
 * 2. If the user is a super admin.
 * 3. If the user has admin access to the app.
 * 4. If the user has the required access type for the app.
 *
 * If no allowedAccessTypes are provided, any user with a valid access entry for this app gets access.
 */
export const checkAppAccessOrRejectUnauthorized = ({
    appName,
    allowedAccessTypes,
}: {
    appName: AppValue;
    allowedAccessTypes?: AppAccessTypeValue[];
}) =>
    createMiddleware(async (c: Context<{ Variables: HonoVariables }>, next) => {
        const user = c.get("user");

        if (!user) {
            return c.json(
                getErrorApiResponse("Unauthorized! Please login."),
                API_RESPONSE_STATUS_CODES.UNAUTHORIZED
            );
        }

        if (user.type === "admin") {
            return next();
        }

        const [appAccess] = await db
            .select()
            .from(appAccessTable)
            .where(
                and(
                    eq(appAccessTable.userId, user.id),
                    eq(appAccessTable.app, appName)
                )
            );

        if (appAccess && appAccess.accessType === APP_ACCESS_TYPES.ADMIN) {
            return next();
        }

        if (
            !appAccess ||
            (allowedAccessTypes &&
                !allowedAccessTypes.includes(appAccess.accessType))
        ) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You are not allowed to access this resource."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const userIdParam = c.req.param("userId");

        if (userIdParam && userIdParam !== user.id) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You are not allowed to access this resource."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        c.set("userAppAccess", appAccess.accessType);

        return next();
    });

export function checkIfUserHasAccessToResource({
    user,
    userAppAccess,
    resourceOwnerId,
}: {
    user: AuthUser;
    userAppAccess?: AppAccessTypeValue;
    resourceOwnerId: string;
}) {
    if (user.type === USER_TYPES.ADMIN) {
        return true;
    }

    if (userAppAccess === APP_ACCESS_TYPES.ADMIN) {
        return true;
    }

    return user.id === resourceOwnerId;
}
