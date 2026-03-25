import { apiInstance } from "@/lib/api";
import type { UpdateTeamRuleSectionApiResponse } from "@gloo-work-portal/api-types";
import type { UpdateTeamRuleSectionSchema } from "@gloo-work-portal/validators/team-rule";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = UpdateTeamRuleSectionSchema & { id: string };

export const updateTeamRuleSection = async ({ id, ...data }: Data) => {
    const response = await apiInstance.patch(`/admin/team-rules/${id}`, data);

    return response.data as UpdateTeamRuleSectionApiResponse;
};

export const useUpdateTeamRuleSection = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => updateTeamRuleSection(data),
        mutationKey: ["admin-team-rule-sections", { type: "update" }],
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ["admin-team-rule-sections"],
            });
            await queryClient.invalidateQueries({
                queryKey: ["team-rule-sections"],
            });
        },
    });
};
