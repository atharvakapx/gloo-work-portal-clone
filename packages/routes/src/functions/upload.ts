import { UPLOAD_STATUSES, UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { db } from "@gloo-work-portal/db";
import { uploadTable } from "@gloo-work-portal/db/schemas";
import { generateDbId } from "@gloo-work-portal/db/utils";
import { storage } from "@gloo-work-portal/storage";
import type { UploadTypeValue } from "@gloo-work-portal/types/db";
import { getFileExtension } from "@gloo-work-portal/utils/general";
import type { CreateUploadSchema } from "@gloo-work-portal/validators/upload";

// Editor images are embedded into description HTML as <img src="..."> and must
// stay reachable forever. Routing them through getFileUrl's public branch
// returns an unsigned `${S3_PUBLIC_URL}/public/editor-image/...` URL with no
// expiry. Requires `S3_PUBLIC_URL` to be set to the public CDN host —
// see docs/r2-public-cdn-setup.md.
export const PUBLIC_UPLOAD_TYPES: UploadTypeValue[] = [
    UPLOAD_TYPES.EDITOR_IMAGE,
];

export async function createUpload(
    data: CreateUploadSchema & { uploadedBy: string }
) {
    const { type, fileType, fileSize, uploadedBy } = data;

    const isPublic = PUBLIC_UPLOAD_TYPES.includes(type);

    const uploadId = generateDbId("UPLOAD");

    const upload = await db.transaction(async (tx) => {
        const key = `${type}/${uploadId}.${getFileExtension(fileType)}`;

        const url = await storage.getUploadUrl({
            contentType: fileType,
            isPublic,
            key,
        });

        await tx.insert(uploadTable).values({
            id: uploadId,
            type,
            fileType,
            key,
            size: fileSize,
            uploadedBy,
            status: UPLOAD_STATUSES.PENDING,
            isPublic,
        });

        const readUrl = await storage.getFileUrl({ key, isPublic });

        return {
            id: uploadId,
            url,
            readUrl,
        };
    });

    return upload;
}
