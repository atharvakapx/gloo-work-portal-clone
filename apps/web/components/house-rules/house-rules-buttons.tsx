"use client";

import { useTeamRuleSections } from "@/hooks/team-rules/useTeamRuleSections";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";

export function HouseRulesButtons() {
    const { data, isLoading } = useTeamRuleSections();

    const sections = data?.sections ?? [];

    if (isLoading) {
        return (
            <div className="bg-background sticky top-0 z-50 flex w-full items-center justify-center rounded-t-xl p-8 shadow-sm shadow-black/50">
                <div className="grid w-full max-w-5xl grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                    ))}
                </div>
            </div>
        );
    }

    if (!sections.length) return null;

    return (
        <div className="bg-background sticky top-0 z-50 flex w-full items-center justify-center rounded-t-xl p-8 shadow-sm shadow-black/50">
            <div className="grid w-full max-w-5xl grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {sections.map((section) => (
                    <Button
                        key={section.id}
                        asChild
                        variant="default"
                        size="lg"
                    >
                        <a href={`#${section.slug}`}>{section.tabTitle}</a>
                    </Button>
                ))}
            </div>
        </div>
    );
}
