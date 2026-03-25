import { apiInstance } from "@/lib/api";
import type { ReorderTeamRuleSectionsApiResponse } from "@gloo-work-portal/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Data = { orderedIds: string[] };

export const reorderTeamRuleSections = async (data: Data) => {
    const response = await apiInstance.post("/admin/team-rules/reorder", data);

    return response.data as ReorderTeamRuleSectionsApiResponse;
};

export const useReorderTeamRuleSections = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Data) => reorderTeamRuleSections(data),
        mutationKey: ["admin-team-rule-sections", { type: "reorder" }],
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
