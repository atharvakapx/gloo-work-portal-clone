import type {
    CreateTeamRuleSectionApiResponse,
    DeleteTeamRuleSectionApiResponse,
    ReorderTeamRuleSectionsApiResponse,
    UpdateTeamRuleSectionApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { APPS, APP_ACCESS_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createTeamRuleSectionSchema,
    reorderTeamRuleSectionsSchema,
    updateTeamRuleSectionSchema,
} from "@gloo-work-portal/validators/team-rule";
import { Hono } from "hono";
import {
    createTeamRuleSection,
    deleteTeamRuleSection,
    getAllTeamRuleSections,
    getTeamRuleSectionById,
    reorderTeamRuleSections,
    updateTeamRuleSection,
} from "../../../functions/team-rule";
import type { HonoVariables } from "../../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../../utils/auth";

const adminTeamRulesRoutes = new Hono<{ Variables: HonoVariables }>();

// GET all sections (including unpublished)
adminTeamRulesRoutes.get(
    "/admin/team-rules",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const sections = await getAllTeamRuleSections();

        return c.json(
            getSuccessApiResponse(
                { sections },
                "Team rule sections fetched successfully!"
            )
        );
    }
);

// POST reorder - MUST be before /:id to prevent "reorder" matching as an id
adminTeamRulesRoutes.post(
    "/admin/team-rules/reorder",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { data, error } = await validateReqBody(
            c.req,
            reorderTeamRuleSectionsSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, reorderError] = await tryCatch(
            reorderTeamRuleSections(data.orderedIds)
        );

        if (reorderError) {
            const errorMessage = getErrorMessage(reorderError);
            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        return c.json(
            getSuccessApiResponse(
                result,
                "Team rule sections reordered successfully!"
            ) satisfies ReorderTeamRuleSectionsApiResponse
        );
    }
);

// GET single section by id
adminTeamRulesRoutes.get(
    "/admin/team-rules/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();
        const section = await getTeamRuleSectionById(id);

        if (!section) {
            return c.json(
                getErrorApiResponse("Team rule section not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                section,
                "Team rule section fetched successfully!"
            )
        );
    }
);

// POST create
adminTeamRulesRoutes.post(
    "/admin/team-rules",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createTeamRuleSectionSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, createError] = await tryCatch(
            createTeamRuleSection({
                ...data,
                createdBy: user.id,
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
                result,
                "Team rule section created successfully!"
            ) satisfies CreateTeamRuleSectionApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

// PATCH update
adminTeamRulesRoutes.patch(
    "/admin/team-rules/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateTeamRuleSectionSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [result, updateError] = await tryCatch(
            updateTeamRuleSection({
                ...data,
                id,
                updatedBy: user.id,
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
                "Team rule section updated successfully!"
            ) satisfies UpdateTeamRuleSectionApiResponse
        );
    }
);

// DELETE soft delete
adminTeamRulesRoutes.delete(
    "/admin/team-rules/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.HOUSE_RULES,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");
        const { id } = c.req.param();

        const [result, deleteError] = await tryCatch(
            deleteTeamRuleSection(id, user.id)
        );

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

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
                "Team rule section deleted successfully!"
            ) satisfies DeleteTeamRuleSectionApiResponse
        );
    }
);

export { adminTeamRulesRoutes };
