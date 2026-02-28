import type {
    AddOffInLieuApiResponse,
    AdjustLeaveBalanceApiResponse,
    ApproveLeaveApplicationApiResponse,
    CancelLeaveApplicationApiResponse,
    CreateLeaveApplicationApiResponse,
    DeclineLeaveApplicationApiResponse,
    GetCompanyLeaveSummaryApiResponse,
    GetLeaveApplicationsApiResponse,
    GetLeaveSettingsApiResponse,
    GetUserLeaveBreakdownApiResponse,
    SetLeaveQuotaApiResponse,
    UpdateLeaveApplicationApiResponse,
    UpdateLeaveSettingsApiResponse,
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
    addOffInLieuSchema,
    adjustLeaveBalanceSchema,
    createLeaveApplicationSchema,
    declineLeaveApplicationSchema,
    setAnnualLeaveQuotaSchema,
    setConcurrentLeaveLimitSchema,
    updateLeaveApplicationSchema,
} from "@gloo-work-portal/validators/leave";
import { Hono } from "hono";
import {
    addOffInLieu,
    adjustLeaveBalance,
    approveLeaveApplication,
    cancelLeaveApplication,
    createLeaveApplication,
    declineLeaveApplication,
    getCompanyLeaveSummary,
    getLeaveApplications,
    getLeaveSettings,
    getUserLeaveBreakdown,
    setLeaveQuota,
    updateLeaveApplication,
    updateLeaveSettings,
} from "../../../functions/leave";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const adminLeavesRoutes = new Hono<{ Variables: HonoVariables }>();

adminLeavesRoutes.get(
    "/admin/leaves",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const paginationParams = getRequestParams(c.req);
        const status = c.req.query("status") as
            | "pending"
            | "approved"
            | "declined"
            | "cancelled"
            | undefined;
        const year = c.req.query("year");
        const userId = c.req.query("userId");
        const leaveType = c.req.query("leaveType");
        const startDateFrom = c.req.query("startDateFrom");
        const startDateTo = c.req.query("startDateTo");

        const applications = await getLeaveApplications(paginationParams, {
            status,
            year: year ? parseInt(year, 10) : undefined,
            userId,
            leaveType,
            startDateFrom,
            startDateTo,
        });

        return c.json(
            getSuccessApiResponse(
                applications,
                "Leave applications fetched successfully!"
            ) satisfies GetLeaveApplicationsApiResponse
        );
    }
);

adminLeavesRoutes.post(
    "/admin/leaves/apply-on-behalf",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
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

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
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

adminLeavesRoutes.get(
    "/admin/leaves/company-summary",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const yearParam = c.req.query("year");
        const parsedYear = yearParam ? parseInt(yearParam, 10) : null;
        const year =
            parsedYear && !isNaN(parsedYear)
                ? parsedYear
                : new Date().getFullYear();

        const [result, error] = await tryCatch(getCompanyLeaveSummary(year));

        if (error) {
            const errorMessage = getErrorMessage(error);
            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Company leave summary fetched successfully!"
            ) satisfies GetCompanyLeaveSummaryApiResponse
        );
    }
);

adminLeavesRoutes.get(
    "/admin/leaves/user-breakdown",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const paginationParams = getRequestParams(c.req);
        const yearParam = c.req.query("year");
        const parsedYear = yearParam ? parseInt(yearParam, 10) : null;
        const year =
            parsedYear && !isNaN(parsedYear)
                ? parsedYear
                : new Date().getFullYear();

        const searchValue = c.req.query("search.value");

        const [result, error] = await tryCatch(
            getUserLeaveBreakdown(paginationParams, {
                year,
                search: searchValue,
            })
        );

        if (error) {
            const errorMessage = getErrorMessage(error);
            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "User leave breakdown fetched successfully!"
            ) satisfies GetUserLeaveBreakdownApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/:id/approve",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const [result, approveError] = await tryCatch(
            approveLeaveApplication(id, user.id)
        );

        if (approveError) {
            const errorMessage = getErrorMessage(approveError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave application approved successfully!"
            ) satisfies ApproveLeaveApplicationApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/:id/decline",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            declineLeaveApplicationSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, declineError] = await tryCatch(
            declineLeaveApplication(id, user.id, data.reason)
        );

        if (declineError) {
            const errorMessage = getErrorMessage(declineError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave application declined successfully!"
            ) satisfies DeclineLeaveApplicationApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/:id/cancel",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

        const [result, cancelError] = await tryCatch(
            cancelLeaveApplication(id, user.id)
        );

        if (cancelError) {
            const errorMessage = getErrorMessage(cancelError);

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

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

adminLeavesRoutes.post(
    "/admin/leaves/off-in-lieu",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            addOffInLieuSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, addError] = await tryCatch(
            addOffInLieu({
                ...data,
                grantedBy: user.id,
            })
        );

        if (addError) {
            const errorMessage = getErrorMessage(addError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Off-in-lieu added successfully!"
            ) satisfies AddOffInLieuApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/balance/adjust",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            adjustLeaveBalanceSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, adjustError] = await tryCatch(
            adjustLeaveBalance({
                ...data,
                adjustedBy: user.id,
            })
        );

        if (adjustError) {
            const errorMessage = getErrorMessage(adjustError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave balance adjusted successfully!"
            ) satisfies AdjustLeaveBalanceApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/quota",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            setAnnualLeaveQuotaSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, setError] = await tryCatch(
            setLeaveQuota({
                ...data,
                updatedBy: user.id,
            })
        );

        if (setError) {
            const errorMessage = getErrorMessage(setError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave quota set successfully!"
            ) satisfies SetLeaveQuotaApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const user = c.get("user");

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

            if (errorMessage.includes("not found")) {
                return c.json(
                    getErrorApiResponse(errorMessage),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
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

adminLeavesRoutes.get(
    "/admin/leaves/settings",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const settings = await getLeaveSettings();

        if (!settings) {
            return c.json(
                getSuccessApiResponse(
                    {
                        id: "",
                        maxConcurrentLeaves: 3,
                        updatedBy: { id: "", name: null },
                    },
                    "Default leave settings!"
                ) satisfies GetLeaveSettingsApiResponse
            );
        }

        return c.json(
            getSuccessApiResponse(
                settings,
                "Leave settings fetched successfully!"
            ) satisfies GetLeaveSettingsApiResponse
        );
    }
);

adminLeavesRoutes.patch(
    "/admin/leaves/settings/concurrent-limit",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.LEAVE_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            setConcurrentLeaveLimitSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updateLeaveSettings({
                ...data,
                updatedBy: user.id,
            })
        );

        if (updateError) {
            const errorMessage = getErrorMessage(updateError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Leave settings updated successfully!"
            ) satisfies UpdateLeaveSettingsApiResponse
        );
    }
);

export { adminLeavesRoutes };
