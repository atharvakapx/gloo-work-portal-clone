import type {
    CreateServiceApiResponse,
    DeleteServiceApiResponse,
    GetAllServicesApiResponse,
    GetServiceByIdApiResponse,
    UpdateServiceApiResponse,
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
    createServiceSchema,
    updateServiceSchema,
} from "@gloo-work-portal/validators/service";
import { Hono } from "hono";
import {
    createService,
    deleteService,
    getAllServices,
    getServiceById,
    updateService,
} from "../../functions/service";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const servicesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/services"
);

servicesRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createServiceSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [service, createServiceError] = await tryCatch(
            createService({ ...data, createdBy: user.id })
        );

        if (createServiceError) {
            const errorMessage = getErrorMessage(createServiceError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                service,
                "Service created successfully!"
            ) satisfies CreateServiceApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

servicesRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const services = await getAllServices(params);

        return c.json(
            getSuccessApiResponse(
                services,
                "All services fetched successfully!"
            ) satisfies GetAllServicesApiResponse
        );
    }
);

servicesRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
    }),
    async (c) => {
        const { id } = c.req.param();

        const service = await getServiceById(id);

        if (!service) {
            return c.json(
                getErrorApiResponse("Service not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                service,
                "Service fetched successfully!"
            ) satisfies GetServiceByIdApiResponse
        );
    }
);

servicesRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.QUOTATION_GENERATOR,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateServiceSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateError] = await tryCatch(updateService({ ...data, id }));

        if (updateError) {
            const errorMessage = getErrorMessage(updateError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Service updated successfully!"
            ) satisfies UpdateServiceApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

servicesRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteService(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Service deleted successfully!"
            ) satisfies DeleteServiceApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { servicesRoutes };
