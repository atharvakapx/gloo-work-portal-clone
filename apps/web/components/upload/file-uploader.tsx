"use client";

import { useUploadFile } from "@/hooks/uploads/useUploadFile";
import { UPLOAD_TYPES } from "@gloo-work-portal/constants/db";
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

export function FileUploader() {
    const [isUploading, setIsUploading] = React.useState(false);
    const [file, setFile] = React.useState<File | null>();

    const { mutateAsync } = useUploadFile();

    const onUpload = React.useCallback(async (file: File) => {
        try {
            setIsUploading(true);

            const res = await mutateAsync({
                file,
                type: UPLOAD_TYPES.EXPENSE_FILE,
            });

            console.log({ res });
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
    }, []);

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
                maxFiles={2}
                maxSize={4 * 1024 * 1024}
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
                            Or click to browse (max 2 files, up to 4MB each)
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
                    {[file].map((file, index) => (
                        <FileUploadItem key={index} value={file}>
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
                    ))}
                </FileUploadList>
            </FileUpload>
            {/* {uploadFiles.length > 0 ? (
                <div className="flex flex-col gap-4">
                    <p className="text-sm font-medium">Uploaded files</p>
                    <div className="flex items-center gap-2 overflow-x-auto">
                        {uploadedFiles.map((file) => (
                            <div key={file.key} className="relative size-20">
                                <Image
                                    src={file.ufsUrl}
                                    alt={file.name}
                                    fill
                                    sizes="100px"
                                    className="aspect-square rounded-md object-cover"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            ) : null} */}
        </div>
    );
}

// export function FileUploader() {
//     const [files, setFiles] = React.useState<File[]>([]);

//     const onFileReject = React.useCallback((file: File, message: string) => {
//         toast(message, {
//             description: `"${
//                 file.name.length > 20
//                     ? `${file.name.slice(0, 20)}...`
//                     : file.name
//             }" has been rejected`,
//         });
//     }, []);

//     return (
//         <FileUpload
//             maxFiles={1}
//             maxSize={20 * 1024 * 1024}
//             value={files}
//             onValueChange={setFiles}
//             onFileReject={onFileReject}
//         >
//             <FileUploadDropzone>
//                 <div className="flex flex-col items-center gap-1">
//                     <div className="flex items-center justify-center rounded-full border p-2.5">
//                         <Upload className="text-muted-foreground size-6" />
//                     </div>
//                     <p className="text-sm font-medium">
//                         Drag & drop files here
//                     </p>
//                     <p className="text-muted-foreground text-xs">
//                         Or click to browse (max 1 files, up to 20MB each)
//                     </p>
//                 </div>
//                 <FileUploadTrigger asChild>
//                     <Button variant="outline" size="sm" className="mt-2 w-fit">
//                         Browse files
//                     </Button>
//                 </FileUploadTrigger>
//             </FileUploadDropzone>

//             <FileUploadList>
//                 {files.map((file, index) => (
//                     <FileUploadItem key={index} value={file}>
//                         <FileUploadItemPreview />
//                         <FileUploadItemMetadata />
//                         <FileUploadItemDelete asChild>
//                             <Button
//                                 variant="ghost"
//                                 size="icon"
//                                 className="size-7"
//                             >
//                                 <X />
//                             </Button>
//                         </FileUploadItemDelete>
//                     </FileUploadItem>
//                 ))}
//             </FileUploadList>
//         </FileUpload>
//     );
// }
