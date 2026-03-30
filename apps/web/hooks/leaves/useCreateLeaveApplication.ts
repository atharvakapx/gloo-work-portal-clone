import { apiInstance } from "@/lib/api";
import type { CreateLeaveApplicationApiResponse } from "@gloo-work-portal/api-types";
import type { CreateLeaveApplicationSchema } from "@gloo-work-portal/validators/leave";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateLeaveApplicationSchema;

async function createLeaveApplication(data: Data) {
    const response = await apiInstance.post("/leaves", data);

    return response.data as CreateLeaveApplicationApiResponse;
}

export function useCreateLeaveApplication() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createLeaveApplication(data),
        mutationKey: ["leave-applications", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["leave-applications"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["leave-balance"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-leave-calendar"],
            });
        },
    });
}
