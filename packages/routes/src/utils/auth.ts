import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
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

// * If no allowedAccessTypes are provided, all authenticated users get access.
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

        return next();
    });
