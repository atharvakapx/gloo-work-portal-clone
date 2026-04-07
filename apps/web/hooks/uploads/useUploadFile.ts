import { apiInstance } from "@/lib/api";
import type { UploadFileApiResponseType } from "@gloo-work-portal/api-types";
import type { UploadType } from "@gloo-work-portal/constants/db";
import type { CreateUploadSchema } from "@gloo-work-portal/validators/upload";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

type Data = {
    file: File;
    type: UploadType;
    onProgress?: (progress: number) => void;
};

export const uploadFile = async ({ file, type, onProgress }: Data) => {
    const requestBody = {
        fileType: file.type,
        fileSize: file.size,
        type: type,
    } as CreateUploadSchema;

    const response = await apiInstance.post(`/uploads`, requestBody);

    const responseData = response.data as UploadFileApiResponseType;

    if (!responseData.success) {
        throw new Error(responseData.message ?? "Upload request failed");
    }

    try {
        const fileBinary = await file.arrayBuffer();

        await axios.put(responseData.result.url, new Uint8Array(fileBinary), {
            headers: {
                "Content-Type": file.type,
            },
            onUploadProgress: (event) => {
                if (onProgress && event.total) {
                    const progress = Math.round(
                        (event.loaded * 100) / event.total
                    );
                    onProgress(progress);
                }
            },
        });

        const result = { ...responseData.result, fileName: file.name };

        return result;
    } catch (error) {
        console.error("File upload error:", error);
        throw error;
    }
};

export const useUploadFile = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => uploadFile(data),
        mutationKey: ["uploads", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["uploads"],
            });
        },
    });
};
