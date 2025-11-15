import type {
    CreateClientApiResponse,
    DeleteClientApiResponse,
    GetAllClientsApiResponse,
    GetClientByIdApiResponse,
    GetSearchClientsApiResponse,
    UpdateClientApiResponse,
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
    createClientSchema,
    updateClientSchema,
} from "@gloo-work-portal/validators/client";
import { Hono } from "hono";
import {
    createClient,
    deleteClient,
    getAllClients,
    getClientById,
    searchClientsByOrganizationName,
    updateClient,
} from "../../functions/client";
import type { HonoVariables } from "../../types";
import {
    checkAppAccessOrRejectUnauthorized,
    checkAuthOrRejectUnauthorized,
} from "../../utils/auth";

const clientsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/clients"
);

clientsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CLIENT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createClientSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [client, createClientError] = await tryCatch(
            createClient({ ...data, submittedBy: user.id })
        );

        if (createClientError) {
            const errorMessage = getErrorMessage(createClientError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                client,
                "Client created successfully!"
            ) satisfies CreateClientApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

clientsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized(),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CLIENT_MANAGER,
    }),
    async (c) => {
        const params = getRequestParams(c.req);

        const clients = await getAllClients(params);

        return c.json(
            getSuccessApiResponse(
                clients,
                "All clients fetched successfully!"
            ) satisfies GetAllClientsApiResponse
        );
    }
);

clientsRoutes.get("/search", checkAuthOrRejectUnauthorized(), async (c) => {
    const q = c.req.query("q") ?? "";

    const clients = await searchClientsByOrganizationName(q);

    return c.json(
        getSuccessApiResponse(
            clients,
            "Clients fetched successfully!"
        ) satisfies GetSearchClientsApiResponse
    );
});

clientsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized(),
    // checkAppAccessOrRejectUnauthorized({
    // appName: APPS.CLIENT_MANAGER,
    // }),
    async (c) => {
        const { id } = c.req.param();

        const client = await getClientById(id);

        if (!client) {
            return c.json(
                getErrorApiResponse("Client not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                client,
                "Client fetched successfully!"
            ) satisfies GetClientByIdApiResponse
        );
    }
);

clientsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CLIENT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateClientSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateClientError] = await tryCatch(
            updateClient({ ...data, id })
        );

        if (updateClientError) {
            const errorMessage = getErrorMessage(updateClientError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Client updated successfully!"
            ) satisfies UpdateClientApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

clientsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({
        allowedRoles: [USER_TYPES.ADMIN],
    }),
    checkAppAccessOrRejectUnauthorized({
        appName: APPS.CLIENT_MANAGER,
        allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
    }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteClient(id));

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
                "Client deleted successfully!"
            ) satisfies DeleteClientApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { clientsRoutes };
