import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
import { z } from "zod";

export const createUploadSchema = z
    .object({
        type: z.enum(UPLOAD_TYPES),
        fileType: z
            .string("File type is required")
            .min(1, "File type is required"),
        fileSize: z
            .number("File size is required")
            .min(1, "File size is required"),
    })
    .check((ctx) => {
        const { type, fileType, fileSize } = ctx.value;

        switch (type) {
            case UPLOAD_TYPES.EXPENSE_FILE:
                if (
                    !(
                        fileType.startsWith("image/") ||
                        fileType === "application/pdf"
                    )
                ) {
                    ctx.issues.push({
                        code: "custom",
                        message:
                            "For expense file, only image and pdf are allowed",
                        input: fileType,
                    });
                }

                if (fileSize > 20 * 1024 * 1024) {
                    ctx.issues.push({
                        code: "custom",
                        message: "File size must be less than or equal to 20MB",
                        input: fileSize,
                    });
                }
                break;
            case UPLOAD_TYPES.PROJECT_INVOICE_FILE:
                if (
                    !(
                        fileType.startsWith("image/") ||
                        fileType === "application/pdf"
                    )
                ) {
                    ctx.issues.push({
                        code: "custom",
                        message:
                            "For invoice file, only image and pdf are allowed",
                        input: fileType,
                    });
                }

                if (fileSize > 20 * 1024 * 1024) {
                    ctx.issues.push({
                        code: "custom",
                        message: "File size must be less than or equal to 20MB",
                        input: fileSize,
                    });
                }
                break;
            case UPLOAD_TYPES.EDITOR_IMAGE:
                if (!fileType.startsWith("image/")) {
                    ctx.issues.push({
                        code: "custom",
                        message: "Only image files are allowed",
                        input: fileType,
                    });
                }

                if (fileSize > 10 * 1024 * 1024) {
                    ctx.issues.push({
                        code: "custom",
                        message:
                            "Image size must be less than or equal to 10MB",
                        input: fileSize,
                    });
                }
                break;
        }
    });

export type CreateUploadSchema = z.infer<typeof createUploadSchema>;
