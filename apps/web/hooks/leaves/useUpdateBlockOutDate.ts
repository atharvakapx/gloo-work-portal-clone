import { apiInstance } from "@/lib/api";
import type { UpdateBlockOutDateApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateBlockOutDateSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateBlockOutDateSchema & { id: string };

async function updateBlockOutDate(data: Data) {
    const { id, ...rest } = data;
    const response = await apiInstance.patch(
        `/admin/block-out-dates/${id}`,
        rest
    );

    return response.data as UpdateBlockOutDateApiResponse;
}

export function useUpdateBlockOutDate() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateBlockOutDate(data),
        mutationKey: ["block-out-dates", { type: "update" }],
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
