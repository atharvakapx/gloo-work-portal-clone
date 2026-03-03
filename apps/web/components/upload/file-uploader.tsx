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

type Props = {
    maxSizeInMB?: number;
    type: UploadType;
    onUploaded?: (id: string) => void;
    defaultValue?: string;
    fileAcceptTypes?: string;
};

function getFileLabel(url: string): string {
    try {
        // Strip query parameters
        const cleanUrl = url.split("?")[0];

        // Get filename from URL
        const filename = cleanUrl.split("/").pop() ?? "";

        // Get extension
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

export function FileUploader({
    maxSizeInMB = 5,
    type,
    onUploaded,
    defaultValue,
    fileAcceptTypes = "image/*",
}: Props) {
    const [isUploading, setIsUploading] = React.useState(false);
    const [file, setFile] = React.useState<File | null>();
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(
        defaultValue ?? null
    );

    const { mutateAsync } = useUploadFile();

    const onUpload = React.useCallback(
        async (
            file: File,
            { onProgress }: { onProgress: (progress: number) => void }
        ) => {
            try {
                setIsUploading(true);

                const res = await mutateAsync({
                    file,
                    type,
                    onProgress,
                });

                setPreviewUrl(null);
                setFile(file);
                onUploaded?.(res.id);
            } catch (error) {
                setIsUploading(false);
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

    const handleRemove = () => {
        setFile(null);
        setPreviewUrl(null);
        onUploaded?.("");
    };

    return (
        <div className="flex flex-col gap-6">
            <FileUpload
                accept={fileAcceptTypes}
                maxFiles={1}
                maxSize={maxSizeInMB * 1024 * 1024}
                onAccept={(files) => setFile(files?.[0])}
                onUpload={(files, { onProgress }) =>
                    onUpload(files[0], {
                        onProgress: (progress) =>
                            onProgress(files[0], progress),
                    })
                }
                onFileReject={onFileReject}
                disabled={isUploading}
            >
                <FileUploadDropzone>
                    <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center justify-center rounded-full border p-2.5">
                            <Upload className="text-muted-foreground size-6" />
                        </div>
                        <p className="text-sm font-medium">
                            Drag & drop images here
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {`Or click to browse (max 1 files, up to ${maxSizeInMB} MB each)`}
                        </p>
                    </div>
                    <FileUploadTrigger asChild>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 w-fit"
                        >
                            Browse files
                        </Button>
                    </FileUploadTrigger>
                </FileUploadDropzone>

                <FileUploadList>
                    {file && (
                        <FileUploadItem value={file}>
                            <div className="flex w-full items-center gap-2">
                                <FileUploadItemPreview />
                                <FileUploadItemMetadata />
                                <FileUploadItemDelete asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-7"
                                        onClick={handleRemove}
                                    >
                                        <X />
                                    </Button>
                                </FileUploadItemDelete>
                            </div>
                            <FileUploadItemProgress />
                        </FileUploadItem>
                    )}
                </FileUploadList>

                {!file && previewUrl && (
                    <div className="border-border flex items-center gap-3 rounded-md border p-2">
                        {/\.pdf(\?|$)/i.test(previewUrl) ? (
                            <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-md">
                                <FileText className="text-muted-foreground size-5" />
                            </div>
                        ) : (
                            <img
                                src={previewUrl}
                                alt="Default Preview"
                                className="size-10 shrink-0 rounded-md object-contain"
                            />
                        )}

                        <a
                            href={previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 flex-1 truncate text-sm hover:underline"
                        >
                            {getFileLabel(previewUrl)}
                        </a>

                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0"
                            onClick={handleRemove}
                        >
                            <X />
                        </Button>
                    </div>
                )}
            </FileUpload>
        </div>
    );
}
