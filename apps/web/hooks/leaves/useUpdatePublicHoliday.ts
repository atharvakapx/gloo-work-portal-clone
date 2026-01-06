import { apiInstance } from "@/lib/api";
import type { UpdatePublicHolidayApiResponse } from "@gloo-work-portal/api-types";
import type { UpdatePublicHolidaySchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdatePublicHolidaySchema & { id: string };

async function updatePublicHoliday(data: Data) {
    const { id, ...rest } = data;
    const response = await apiInstance.patch(
        `/admin/public-holidays/${id}`,
        rest
    );

    return response.data as UpdatePublicHolidayApiResponse;
}

export function useUpdatePublicHoliday() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updatePublicHoliday(data),
        mutationKey: ["public-holidays", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["public-holidays"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
