import { apiInstance } from "@/lib/api";
import type { CreateBlockOutDateApiResponse } from "@gloo-work-portal/api-types";
import type { CreateBlockOutDateSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateBlockOutDateSchema;

async function createBlockOutDate(data: Data) {
    const response = await apiInstance.post("/admin/block-out-dates", data);

    return response.data as CreateBlockOutDateApiResponse;
}

export function useCreateBlockOutDate() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createBlockOutDate(data),
        mutationKey: ["block-out-dates", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["block-out-dates"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
