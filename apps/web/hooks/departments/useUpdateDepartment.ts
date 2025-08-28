import { apiInstance } from "@/lib/api";
import type { UpdateDepartmentApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateDepartmentSchema } from "@gloo-work-portal/validators/department";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateDepartmentSchema & { id: string };

export const updateDepartment = async (data: Data) => {
    const response = await apiInstance.patch(`/departments/${data.id}`, data);

    return response.data as UpdateDepartmentApiResponse;
};

export const useUpdateDepartment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateDepartment(data),
        mutationKey: ["departments", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["departments"] });
        },
    });
};
