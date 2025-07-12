import { UPLOAD_STATUSES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { uploadTable } from "@gloo-work-portal/db/schemas";
import { generateDbId } from "@gloo-work-portal/db/utils";
import { storage } from "@gloo-work-portal/services/storage";
import type { UploadTypeValue } from "@gloo-work-portal/types/db";
import type { CreateUploadSchema } from "@gloo-work-portal/validators/upload";

export const PUBLIC_UPLOAD_TYPES: UploadTypeValue[] = [];

export async function createUpload(
    data: CreateUploadSchema & { uploadedBy: string }
) {
    const { type, fileType, fileSize, uploadedBy } = data;

    const isPublic = PUBLIC_UPLOAD_TYPES.includes(type);

    const uploadId = generateDbId("UPLOAD");

    const upload = await db.transaction(async (tx) => {
        const { url, key } = await storage.getUploadUrl({
            contentType: fileType,
            isPublic,
            key: `${type}/${uploadId}`,
        });

        await tx.insert(uploadTable).values({
            id: uploadId,
            type,
            fileType,
            path: key,
            size: fileSize,
            uploadedBy,
            status: UPLOAD_STATUSES.PENDING,
        });

        return {
            id: uploadId,
            url,
        };
    });

    return upload;
}
