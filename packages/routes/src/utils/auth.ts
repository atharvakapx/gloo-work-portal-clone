import type { AuthUser } from "@gloo-work-portal/auth";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APP_ACCESS_TYPES,
    PROJECT_ACCESS_TYPES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import {
    appAccessTable,
    projectAccessTable,
} from "@gloo-work-portal/db/schemas";
import type {
    AppAccessTypeValue,
    AppValue,
    ProjectAccessTypeValue,
    UserTypeValue,
} from "@gloo-work-portal/types/db";
import { getErrorApiResponse } from "@gloo-work-portal/utils/api";
import { and, eq, inArray } from "drizzle-orm";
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
    appName: AppValue | AppValue[];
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

        if (user.type === USER_TYPES.ADMIN) {
            c.set("userAppAccess", APP_ACCESS_TYPES.ADMIN);
            return next();
        }

        const appNames = Array.isArray(appName) ? appName : [appName];

        const appAccesses = await db
            .select()
            .from(appAccessTable)
            .where(
                and(
                    eq(appAccessTable.userId, user.id),
                    inArray(appAccessTable.app, appNames)
                )
            );

        // Check if any of the matched accesses is admin
        const adminAccess = appAccesses.find(
            (a) => a.accessType === APP_ACCESS_TYPES.ADMIN
        );
        if (adminAccess) {
            c.set("userAppAccess", APP_ACCESS_TYPES.ADMIN);
            return next();
        }

        // Check if any matched access has an allowed access type
        const validAccess = appAccesses.find(
            (a) =>
                !allowedAccessTypes || allowedAccessTypes.includes(a.accessType)
        );

        if (!validAccess) {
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

        c.set("userAppAccess", validAccess.accessType);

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

/**
 * @description
 * Check if a user has access to a specific project.
 *
 * @param userId - The user ID to check access for
 * @param projectId - The project ID to check access against
 * @param allowedRoles - Optional array of allowed access types (MANAGER, TEAM, EXTERNAL)
 *
 * @returns Object with hasAccess boolean and the user's accessType if they have access
 */
export async function checkProjectAccess(
    userId: string,
    projectId: string,
    allowedRoles?: ProjectAccessTypeValue[]
): Promise<{ hasAccess: boolean; accessType?: ProjectAccessTypeValue }> {
    const [access] = await db
        .select({ accessType: projectAccessTable.accessType })
        .from(projectAccessTable)
        .where(
            and(
                eq(projectAccessTable.userId, userId),
                eq(projectAccessTable.projectId, projectId)
            )
        );

    if (!access) {
        return { hasAccess: false };
    }

    if (allowedRoles && !allowedRoles.includes(access.accessType)) {
        return { hasAccess: false, accessType: access.accessType };
    }

    return { hasAccess: true, accessType: access.accessType };
}

/**
 * @description
 * Middleware to check project-level access.
 * Expects projectId to be available as a route parameter.
 *
 * Permission matrix:
 * - MANAGER: Full access (view, edit, manage team, budget)
 * - TEAM: Can view all tasks, edit own tasks, no invoice/budget access
 * - EXTERNAL: Can only view/edit own tasks and submissions
 */
export const checkProjectAccessOrRejectUnauthorized = ({
    allowedRoles,
    projectIdParam = "projectId",
}: {
    allowedRoles?: ProjectAccessTypeValue[];
    projectIdParam?: string;
} = {}) =>
    createMiddleware(async (c: Context<{ Variables: HonoVariables }>, next) => {
        const user = c.get("user");

        if (!user) {
            return c.json(
                getErrorApiResponse("Unauthorized! Please login."),
                API_RESPONSE_STATUS_CODES.UNAUTHORIZED
            );
        }

        // Admin users bypass project-level access checks
        if (user.type === USER_TYPES.ADMIN) {
            c.set("userProjectAccess", PROJECT_ACCESS_TYPES.MANAGER);
            return next();
        }

        // App-level admins (set by checkAppAccessOrRejectUnauthorized) get
        // manager-equivalent access to every project in that app.
        const userAppAccess = c.get("userAppAccess");
        if (userAppAccess === APP_ACCESS_TYPES.ADMIN) {
            c.set("userProjectAccess", PROJECT_ACCESS_TYPES.MANAGER);
            return next();
        }

        const projectId = c.req.param(projectIdParam);

        if (!projectId) {
            return c.json(
                getErrorApiResponse("Project ID is required."),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const { hasAccess, accessType } = await checkProjectAccess(
            user.id,
            projectId,
            allowedRoles
        );

        if (!hasAccess) {
            return c.json(
                getErrorApiResponse(
                    "Unauthorized! You do not have access to this project."
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        c.set("userProjectAccess", accessType);
        return next();
    });
