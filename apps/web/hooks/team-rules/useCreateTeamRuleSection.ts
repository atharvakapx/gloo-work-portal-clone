import { apiInstance } from "@/lib/api";
import type { CreateTeamRuleSectionApiResponse } from "@gloo-work-portal/api-types";
import type { CreateTeamRuleSectionSchema } from "@gloo-work-portal/validators/team-rule";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = CreateTeamRuleSectionSchema;

export const createTeamRuleSection = async (data: Data) => {
    const response = await apiInstance.post("/admin/team-rules", data);

    return response.data as CreateTeamRuleSectionApiResponse;
};

export const useCreateTeamRuleSection = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => createTeamRuleSection(data),
        mutationKey: ["admin-team-rule-sections", { type: "create" }],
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
