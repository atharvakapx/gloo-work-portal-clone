/* eslint-disable @next/next/no-img-element */
"use client";

import { useUploadFile } from "@/hooks/uploads/useUploadFile";
import { type UploadType } from "@gloo-work-portal/constants/db";
import { Button } from "@gloo-work-portal/ui/components/button";
import {
    FileUpload,
    FileUploadDropzone,
    FileUploadItem,
    FileUploadItemDelete,
    FileUploadItemMetadata,
    FileUploadItemPreview,
    FileUploadItemProgress,
    FileUploadList,
    FileUploadTrigger,
} from "@gloo-work-portal/ui/components/file-upload";
import { FileText, Upload, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

export type DefaultFileItem = {
    id: string;
    url: string;
};

type Props = {
    maxSizeInMB?: number;
    maxFiles?: number;
    type: UploadType;
    onUploaded?: (id: string) => void;
    onUploadedIds?: (ids: string[]) => void;
    onRemovedDefaultIds?: (ids: string[]) => void;
    defaultValue?: string;
    defaultValues?: string[];
    defaultItems?: DefaultFileItem[];
    fileAcceptTypes?: string;
};

function getFileLabel(url: string): string {
    try {
        const cleanUrl = url.split("?")[0];
        const filename = cleanUrl.split("/").pop() ?? "";
        const extension = filename.split(".").pop()?.toLowerCase() ?? "";

        const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
        const videoExtensions = ["mp4", "mov", "avi", "webm", "mkv"];
        const pdfExtensions = ["pdf"];

        if (imageExtensions.includes(extension)) return "Existing Image";
        if (videoExtensions.includes(extension)) return "Existing Video";
        if (pdfExtensions.includes(extension)) return "Existing PDF";
        return "Existing File";
    } catch {
        return "Existing File";
    }
}

function FilePreviewItem({
    url,
    onRemove,
}: {
    url: string;
    onRemove: () => void;
}) {
    return (
        <div className="border-border flex items-center gap-3 rounded-md border p-2">
            {/\.pdf(\?|$)/i.test(url) ? (
                <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-md">
                    <FileText className="text-muted-foreground size-5" />
                </div>
            ) : (
                <img
                    src={url}
                    alt="Default Preview"
                    className="size-10 shrink-0 rounded-md object-contain"
                />
            )}

            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 truncate text-sm hover:underline"
            >
                {getFileLabel(url)}
            </a>

            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                onClick={onRemove}
            >
                <X />
            </Button>
        </div>
    );
}

export function FileUploader({
    maxSizeInMB = 5,
    maxFiles = 1,
    type,
    onUploaded,
    onUploadedIds,
    onRemovedDefaultIds,
    defaultValue,
    defaultValues,
    defaultItems,
    fileAcceptTypes = "image/*",
}: Props) {
    const [isUploading, setIsUploading] = React.useState(false);
    const [files, setFiles] = React.useState<File[]>([]);
    const uploadedIdsRef = React.useRef<string[]>([]);
    const removedDefaultIdsRef = React.useRef<string[]>([]);

    // Track existing items with IDs (for edit scenarios)
    const [existingItems, setExistingItems] = React.useState<DefaultFileItem[]>(
        () => defaultItems ?? []
    );

    // Track plain preview URLs (no IDs, for simple defaultValue/defaultValues)
    const [previewUrls, setPreviewUrls] = React.useState<string[]>(() => {
        if (defaultItems && defaultItems.length > 0) return [];
        if (defaultValues && defaultValues.length > 0) return defaultValues;
        if (defaultValue) return [defaultValue];
        return [];
    });

    const { mutateAsync } = useUploadFile();

    const totalFileCount =
        files.length + previewUrls.length + existingItems.length;

    const onUpload = React.useCallback(
        async (
            file: File,
            { onProgress }: { onProgress: (progress: number) => void }
        ) => {
            try {
                setIsUploading(true);
                setFiles((prev) => [...prev, file]);

                const res = await mutateAsync({
                    file,
                    type,
                    onProgress,
                });

                uploadedIdsRef.current = [...uploadedIdsRef.current, res.id];
                onUploadedIds?.(uploadedIdsRef.current);
                onUploaded?.(res.id);
            } catch (error) {
                setFiles((prev) => prev.filter((f) => f !== file));
                toast.error(
                    error instanceof Error
                        ? error.message
                        : "An unknown error occurred"
                );
            } finally {
                setIsUploading(false);
            }
        },
        [] // eslint-disable-line
    );

    const onFileReject = React.useCallback((file: File, message: string) => {
        toast(message, {
            description: `"${
                file.name.length > 20
                    ? `${file.name.slice(0, 20)}...`
                    : file.name
            }" has been rejected`,
        });
    }, []);

    const handleRemoveFile = (index: number) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
        uploadedIdsRef.current = uploadedIdsRef.current.filter(
            (_, i) => i !== index
        );
        onUploadedIds?.(uploadedIdsRef.current);
        if (maxFiles === 1) {
            onUploaded?.("");
        }
    };

    const handleRemoveExistingItem = (index: number) => {
        const item = existingItems[index];
        if (item) {
            removedDefaultIdsRef.current = [
                ...removedDefaultIdsRef.current,
                item.id,
            ];
            onRemovedDefaultIds?.(removedDefaultIdsRef.current);
        }
        setExistingItems((prev) => prev.filter((_, i) => i !== index));
    };

    const handleRemovePreview = (index: number) => {
        setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
        if (maxFiles === 1 && files.length === 0) {
            onUploaded?.("");
            onUploadedIds?.([]);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <FileUpload
                accept={fileAcceptTypes}
                maxFiles={maxFiles}
                maxSize={maxSizeInMB * 1024 * 1024}
                onUpload={(newFiles, { onProgress }) =>
                    onUpload(newFiles[0], {
                        onProgress: (progress) =>
                            onProgress(newFiles[0], progress),
                    })
                }
                onFileReject={onFileReject}
                disabled={isUploading || totalFileCount >= maxFiles}
            >
                <FileUploadDropzone>
                    <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center justify-center rounded-full border p-2.5">
                            <Upload className="text-muted-foreground size-6" />
                        </div>
                        <p className="text-sm font-medium">
                            Drag & drop files here
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {`Or click to browse (max ${maxFiles} file${maxFiles > 1 ? "s" : ""}, up to ${maxSizeInMB} MB each)`}
                        </p>
                    </div>
                    <FileUploadTrigger asChild>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 w-fit"
                            disabled={totalFileCount >= maxFiles}
                        >
                            Browse files
                        </Button>
                    </FileUploadTrigger>
                </FileUploadDropzone>

                <FileUploadList>
                    {files.map((f, index) => (
                        <FileUploadItem key={`${f.name}-${index}`} value={f}>
                            <div className="flex w-full items-center gap-2">
                                <FileUploadItemPreview />
                                <FileUploadItemMetadata />
                                <FileUploadItemDelete asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-7"
                                        onClick={() => handleRemoveFile(index)}
                                    >
                                        <X />
                                    </Button>
                                </FileUploadItemDelete>
                            </div>
                            <FileUploadItemProgress />
                        </FileUploadItem>
                    ))}
                </FileUploadList>
            </FileUpload>

            {existingItems.map((item, index) => (
                <FilePreviewItem
                    key={`existing-${item.id}`}
                    url={item.url}
                    onRemove={() => handleRemoveExistingItem(index)}
                />
            ))}

            {previewUrls.map((url, index) => (
                <FilePreviewItem
                    key={`preview-${index}`}
                    url={url}
                    onRemove={() => handleRemovePreview(index)}
                />
            ))}
        </div>
    );
}
