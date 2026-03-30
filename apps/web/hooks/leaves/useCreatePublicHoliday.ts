import { apiInstance } from "@/lib/api";
import type { CreatePublicHolidayApiResponse } from "@gloo-work-portal/api-types";
import type { CreatePublicHolidaySchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreatePublicHolidaySchema;

async function createPublicHoliday(data: Data) {
    const response = await apiInstance.post("/admin/public-holidays", data);

    return response.data as CreatePublicHolidayApiResponse;
}

export function useCreatePublicHoliday() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createPublicHoliday(data),
        mutationKey: ["public-holidays", { type: "create" }],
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
