import { apiInstance } from "@/lib/api";
import type { CreateDepartmentApiResponse } from "@gloo-work-portal/api-types";
import type { CreateDepartmentSchema } from "@gloo-work-portal/validators/department";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateDepartmentSchema;

export const createDepartment = async (data: Data) => {
    const response = await apiInstance.post("/departments", data);

    return response.data as CreateDepartmentApiResponse;
};

export const useCreateDepartment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createDepartment(data),
        mutationKey: ["departments", { type: "create" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["departments"] });
        },
    });
};
