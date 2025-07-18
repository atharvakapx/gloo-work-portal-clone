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

    console.log("response=>  ", response);

    const responseData = response.data as UploadFileApiResponseType;

    try {
        const fileBinary = await file.arrayBuffer();

        const resp = await axios.put(
            responseData.result.url,
            new Uint8Array(fileBinary),
            {
                headers: {
                    "Content-Type": file.type,
                },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const percentCompleted = Math.round(
                            (progressEvent.loaded * 100) / progressEvent.total
                        );
                        onProgress?.(percentCompleted);
                    }
                },
            }
        );

        console.log("RES=> ", resp);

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
