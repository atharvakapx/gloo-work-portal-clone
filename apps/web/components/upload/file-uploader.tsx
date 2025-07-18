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
import { Upload, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

type Props = {
    maxSizeInMB?: number;
    type: UploadType;
    onUploaded?: (id: string) => void;
};

export function FileUploader({ maxSizeInMB = 5, type, onUploaded }: Props) {
    const [isUploading, setIsUploading] = React.useState(false);
    const [file, setFile] = React.useState<File | null>();

    const { mutateAsync } = useUploadFile();

    const onUpload = React.useCallback(async (file: File) => {
        try {
            setIsUploading(true);

            const res = await mutateAsync({
                file,
                type,
            });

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
    }, []); // eslint-disable-line

    const onFileReject = React.useCallback((file: File, message: string) => {
        toast(message, {
            description: `"${
                file.name.length > 20
                    ? `${file.name.slice(0, 20)}...`
                    : file.name
            }" has been rejected`,
        });
    }, []);

    return (
        <div className="flex flex-col gap-6">
            <FileUpload
                accept="image/*"
                maxFiles={1}
                maxSize={maxSizeInMB * 1024 * 1024}
                onAccept={(files) => setFile(files?.[0])}
                onUpload={(files) => onUpload(files[0])}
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
                                    >
                                        <X />
                                    </Button>
                                </FileUploadItemDelete>
                            </div>
                            <FileUploadItemProgress />
                        </FileUploadItem>
                    )}
                </FileUploadList>
            </FileUpload>
        </div>
    );
}
