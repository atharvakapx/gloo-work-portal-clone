import { apiInstance } from "@/lib/api";
import type { AddOffInLieuApiResponse } from "@gloo-work-portal/api-types";
import type { AddOffInLieuSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = AddOffInLieuSchema;

async function addOffInLieu(data: Data) {
    const response = await apiInstance.post("/admin/leaves/off-in-lieu", data);

    return response.data as AddOffInLieuApiResponse;
}

export function useAddOffInLieu() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => addOffInLieu(data),
        mutationKey: ["off-in-lieu", { type: "add" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["off-in-lieu"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["leave-balance"],
            });
        },
    });
}
