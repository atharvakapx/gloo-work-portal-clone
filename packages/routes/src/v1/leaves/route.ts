import type {
    CancelLeaveApplicationApiResponse,
    CreateLeaveApplicationApiResponse,
    GetLeaveApplicationByIdApiResponse,
    GetLeaveApplicationsApiResponse,
    GetLeaveBalanceApiResponse,
    GetOffInLieuApiResponse,
    GetTeamLeaveCalendarApiResponse,
    UpdateLeaveApplicationApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createLeaveApplicationSchema,
    updateLeaveApplicationSchema,
} from "@gloo-work-portal/validators/leave";
import { Hono } from "hono";
import {
    calculateLeaveBalance,
    cancelLeaveApplication,
    createLeaveApplication,
    getLeaveApplicationById,
    getLeaveApplications,
    getOffInLieu,
    getTeamLeaveCalendar,
    updateLeaveApplication,
} from "../../functions/leave";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
    checkIfUserHasAccessToResource,
} from "../../utils/auth";

const leavesRoutes = new Hono<{ Variables: HonoVariables }>();

function parseYear(
    yearParam: string | undefined,
    fallback?: number
): number | undefined {
    if (!yearParam) {
        return fallback;
    }
    const parsed = parseInt(yearParam, 10);
    if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 9999) {
        return fallback;
    }
    return parsed;
}

leavesRoutes.post(
    "/leaves",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createLeaveApplicationSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [application, createError] = await tryCatch(
            createLeaveApplication({
                ...data,
                appliedBy: user.id,
            })
        );

        if (createError) {
            const errorMessage = getErrorMessage(createError);

            if (
                errorMessage.includes("blocked dates") ||
                errorMessage.includes("concurrent leave limit") ||
                errorMessage.includes("Document")
            ) {
                return c.json(
                    getErrorApiResponse(errorMessage),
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
                application,
                "Leave application created successfully!"
            ) satisfies CreateLeaveApplicationApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

leavesRoutes.get(
    "/leaves/calendar",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const startDate = c.req.query("startDate");
        const endDate = c.req.query("endDate");
        const country = c.req.query("country");

        if (!startDate || !endDate) {
            return c.json(
                getErrorApiResponse("Start date and end date are required!"),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const calendar = await getTeamLeaveCalendar(
            startDate,
            endDate,
            country
        );

        return c.json(
            getSuccessApiResponse(
                calendar,
                "Team leave calendar fetched successfully!"
            ) satisfies GetTeamLeaveCalendarApiResponse
        );
    }
);

leavesRoutes.get(
    "/leaves/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const application = await getLeaveApplicationById(id);

        if (!application) {
            return c.json(
                getErrorApiResponse("Leave application not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: application.user.id,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this leave application!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        return c.json(
            getSuccessApiResponse(
                application,
                "Leave application fetched successfully!"
            ) satisfies GetLeaveApplicationByIdApiResponse
        );
    }
);

leavesRoutes.patch(
    "/leaves/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const existingApplication = await getLeaveApplicationById(id);

        if (!existingApplication) {
            return c.json(
                getErrorApiResponse("Leave application not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: existingApplication.user.id,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to update this leave application!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const { data, error } = await validateReqBody(
            c.req,
            updateLeaveApplicationSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updateLeaveApplication({
                ...data,
                id,
                userId: user.id,
            })
        );

        if (updateError) {
            const errorMessage = getErrorMessage(updateError);

            if (errorMessage.includes("pending applications")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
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
                result,
                "Leave application updated successfully!"
            ) satisfies UpdateLeaveApplicationApiResponse
        );
    }
);

leavesRoutes.delete(
    "/leaves/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        const existingApplication = await getLeaveApplicationById(id);

        if (!existingApplication) {
            return c.json(
                getErrorApiResponse("Leave application not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: existingApplication.user.id,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to cancel this leave application!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const [result, cancelError] = await tryCatch(
            cancelLeaveApplication(id, user.id)
        );

        if (cancelError) {
            const errorMessage = getErrorMessage(cancelError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave application cancelled successfully!"
            ) satisfies CancelLeaveApplicationApiResponse
        );
    }
);

leavesRoutes.get(
    "/users/:userId/leaves",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { userId } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: userId,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this user's leave applications!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const paginationParams = getRequestParams(c.req);
        const status = c.req.query("status") as
            | "pending"
            | "approved"
            | "declined"
            | "cancelled"
            | undefined;
        const yearParam = c.req.query("year");

        const applications = await getLeaveApplications(paginationParams, {
            userId,
            status,
            year: parseYear(yearParam),
        });

        return c.json(
            getSuccessApiResponse(
                applications,
                "Leave applications fetched successfully!"
            ) satisfies GetLeaveApplicationsApiResponse
        );
    }
);

leavesRoutes.get(
    "/users/:userId/leaves/balance",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { userId } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: userId,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this user's leave balance!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const yearParam = c.req.query("year");
        const year = parseYear(yearParam, new Date().getFullYear()) as number;

        const balance = await calculateLeaveBalance(userId, year);

        return c.json(
            getSuccessApiResponse(
                balance,
                "Leave balance fetched successfully!"
            ) satisfies GetLeaveBalanceApiResponse
        );
    }
);

leavesRoutes.get(
    "/users/:userId/leaves/off-in-lieu",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
    }),
    async (c) => {
        const { userId } = c.req.param();
        const user = c.get("user");
        const userAppAccess = c.get("userAppAccess");

        if (
            !checkIfUserHasAccessToResource({
                user,
                userAppAccess,
                resourceOwnerId: userId,
            })
        ) {
            return c.json(
                getErrorApiResponse(
                    "You are not authorized to view this user's off-in-lieu!"
                ),
                API_RESPONSE_STATUS_CODES.FORBIDDEN
            );
        }

        const yearParam = c.req.query("year");
        const year = parseYear(yearParam, new Date().getFullYear()) as number;

        const offInLieu = await getOffInLieu(userId, year);

        return c.json(
            getSuccessApiResponse(
                offInLieu,
                "Off-in-lieu fetched successfully!"
            ) satisfies GetOffInLieuApiResponse
        );
    }
);

export { leavesRoutes };
