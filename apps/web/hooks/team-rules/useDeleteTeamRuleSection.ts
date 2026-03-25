import { apiInstance } from "@/lib/api";
import type { DeleteTeamRuleSectionApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const deleteTeamRuleSection = async (id: string) => {
    const response = await apiInstance.delete(`/admin/team-rules/${id}`);

    return response.data as DeleteTeamRuleSectionApiResponse;
};

export const useDeleteTeamRuleSection = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => deleteTeamRuleSection(id),
        mutationKey: ["admin-team-rule-sections", { type: "delete" }],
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
