import type {
    AcknowledgeAnnouncementApiResponse,
    CreateAnnouncementApiResponse,
    DeleteAnnouncementApiResponse,
    GetAnnouncementByIdApiResponse,
    GetAnnouncementsApiResponse,
    GetUnreadAnnouncementsApiResponse,
    UpdateAnnouncementApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    APP_ACCESS_TYPES,
    APPS,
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
    createAnnouncementSchema,
    updateAnnouncementSchema,
} from "@gloo-work-portal/validators/announcement";
import { Hono } from "hono";
import {
    acknowledgeAnnouncement,
    AnnouncementNotFoundError,
    createAnnouncement,
    deleteAnnouncement,
    getAnnouncementById,
    getAnnouncementsList,
    getUnreadAnnouncementsForUser,
    NotAnAnnouncementRecipientError,
    NotAnnouncementOwnerError,
    updateAnnouncement,
} from "../../functions/announcement";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const announcementsRoutes = new Hono<{ Variables: HonoVariables }>();

// Modal queue: must come before /:id so "unread" doesn't get matched as an id.
//
// Gated by ANNOUNCEMENTS app access — users without USER-level access (e.g.
// external vendors) don't see announcements at all, including the modal.
announcementsRoutes.get(
    "/announcements/unread",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.ANNOUNCEMENTS }),
    async (c) => {
        const user = c.get("user");

        const items = await getUnreadAnnouncementsForUser(user.id);

        return c.json(
            getSuccessApiResponse(
                { items },
                "Unread announcements fetched successfully!"
            ) satisfies GetUnreadAnnouncementsApiResponse
        );
    }
);

announcementsRoutes.get(
    "/announcements",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.ANNOUNCEMENTS }),
    async (c) => {
        const user = c.get("user");
        const params = getRequestParams(c.req);

        const result = await getAnnouncementsList(params, {
            userId: user.id,
        });

        return c.json(
            getSuccessApiResponse(
                result,
                "Announcements fetched successfully!"
            ) satisfies GetAnnouncementsApiResponse
        );
    }
);

announcementsRoutes.post(
    "/announcements",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.ANNOUNCEMENTS,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createAnnouncementSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, createError] = await tryCatch(
            createAnnouncement({ ...data, createdBy: user.id })
        );

        if (createError) {
            return c.json(
                getErrorApiResponse(getErrorMessage(createError)),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Announcement created successfully!"
            ) satisfies CreateAnnouncementApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

announcementsRoutes.get(
    "/announcements/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.ANNOUNCEMENTS }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();
        const isAdmin = c.get("userAppAccess") === APP_ACCESS_TYPES.ADMIN;

        const announcement = await getAnnouncementById({
            id,
            userId: user.id,
            includeAcknowledgements: isAdmin,
        });

        if (!announcement) {
            return c.json(
                getErrorApiResponse("Announcement not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                announcement,
                "Announcement fetched successfully!"
            ) satisfies GetAnnouncementByIdApiResponse
        );
    }
);

announcementsRoutes.patch(
    "/announcements/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.ANNOUNCEMENTS,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateAnnouncementSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updateAnnouncement({
                ...data,
                id,
                updatedBy: user.id,
                updatedByIsSuperAdmin: user.type === USER_TYPES.ADMIN,
            })
        );

        if (updateError) {
            const message = getErrorMessage(updateError);

            if (updateError instanceof AnnouncementNotFoundError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            if (updateError instanceof NotAnnouncementOwnerError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }

            return c.json(
                getErrorApiResponse(message),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Announcement updated successfully!"
            ) satisfies UpdateAnnouncementApiResponse
        );
    }
);

announcementsRoutes.delete(
    "/announcements/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.ANNOUNCEMENTS,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const [result, deleteError] = await tryCatch(
            deleteAnnouncement(id, user.id, user.type === USER_TYPES.ADMIN)
        );

        if (deleteError) {
            const message = getErrorMessage(deleteError);

            if (deleteError instanceof AnnouncementNotFoundError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            if (deleteError instanceof NotAnnouncementOwnerError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }

            return c.json(
                getErrorApiResponse(message),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Announcement deleted successfully!"
            ) satisfies DeleteAnnouncementApiResponse
        );
    }
);

// Gated by ANNOUNCEMENTS app access — only users granted access can ack.
announcementsRoutes.post(
    "/announcements/:id/acknowledge",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({ appName: APPS.ANNOUNCEMENTS }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const [result, ackError] = await tryCatch(
            acknowledgeAnnouncement({ announcementId: id, userId: user.id })
        );

        if (ackError) {
            const message = getErrorMessage(ackError);

            if (ackError instanceof AnnouncementNotFoundError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.NOT_FOUND
                );
            }

            if (ackError instanceof NotAnAnnouncementRecipientError) {
                return c.json(
                    getErrorApiResponse(message),
                    API_RESPONSE_STATUS_CODES.FORBIDDEN
                );
            }

            return c.json(
                getErrorApiResponse(message),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Announcement acknowledged successfully!"
            ) satisfies AcknowledgeAnnouncementApiResponse
        );
    }
);

export { announcementsRoutes };
