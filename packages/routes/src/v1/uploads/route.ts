import type { UploadFileApiResponseType } from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { db } from "@gloo-work-portal/db";
import { uploadTable } from "@gloo-work-portal/db/schemas";
import { storage } from "@gloo-work-portal/storage";
import {
    getErrorApiResponse,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { createUploadSchema } from "@gloo-work-portal/validators/upload";
import { eq } from "drizzle-orm";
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

uploadsRoutes.get("/:id/file", async (c) => {
    const { id } = c.req.param();

    const [upload] = await db
        .select({
            key: uploadTable.key,
            isPublic: uploadTable.isPublic,
        })
        .from(uploadTable)
        .where(eq(uploadTable.id, id));

    if (!upload) {
        return c.json(
            getErrorApiResponse("File not found"),
            API_RESPONSE_STATUS_CODES.NOT_FOUND
        );
    }

    const url = await storage.getSignedReadUrl(upload.key, upload.isPublic);

    return c.redirect(url);
});

export { uploadsRoutes };
