import type { UploadFileApiResponseType } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { createUploadSchema } from "@gloo-work-portal/validators/upload";
import { Hono } from "hono";
import { createUpload } from "../../functions/upload";
import type { HonoVariables } from "../../types";
import { checkAuthOrRejectUnauthorized } from "../../utils/auth";

const uploadsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/uploads"
);

uploadsRoutes.post("/", checkAuthOrRejectUnauthorized(), async (c) => {
    const user = c.get("user");

    const { data, error } = await validateReqBody(c.req, createUploadSchema);

    if (error) {
        return c.json(
            getErrorApiResponse(error),
            API_RESPONSE_STATUS_CODES.BAD_REQUEST
        );
    }

    const upload = await createUpload({
        ...data,
        uploadedBy: user.id,
    });

    return c.json(
        getSuccessApiResponse(
            upload,
            "Upload created successfully!"
        ) satisfies UploadFileApiResponseType
    );
});

export { uploadsRoutes };
