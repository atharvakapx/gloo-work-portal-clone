"use client";

import { useTeamRuleSections } from "@/hooks/team-rules/useTeamRuleSections";
import { Separator } from "@gloo-work-portal/ui/components/separator";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import DOMPurify from "dompurify";

export function TeamRulesViewer() {
    const { data, isLoading, error } = useTeamRuleSections();

    if (isLoading) {
        return (
            <div className="flex w-full justify-center px-8 pb-8">
                <div className="w-full max-w-5xl space-y-8">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="space-y-4">
                            <Skeleton className="h-10 w-64" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-destructive p-8 text-center">
                Failed to load team rules. Please try again later.
            </div>
        );
    }

    const sections = data?.sections ?? [];

    if (!sections.length) {
        return (
            <div className="text-muted-foreground p-8 text-center">
                No team rules published yet.
            </div>
        );
    }

    return (
        <div className="flex w-full justify-center px-8 pb-8">
            <div className="shadow-accent w-full max-w-5xl rounded-2xl shadow-2xl">
                {sections.map((section, idx) => (
                    <div key={section.id}>
                        <div id={section.slug} className="scroll-mt-20 p-8">
                            {section.title && (
                                <div className="mb-5 flex">
                                    <h2 className="text-primary border-chart-3 border-b-2 pb-3 text-3xl font-bold tracking-tight">
                                        {section.title}
                                    </h2>
                                </div>
                            )}

                            {/* Content sanitized with DOMPurify to prevent XSS */}
                            <div
                                className="team-rules-content"
                                dangerouslySetInnerHTML={{
                                    __html: DOMPurify.sanitize(section.content),
                                }}
                            />
                        </div>
                        {idx < sections.length - 1 && <Separator />}
                    </div>
                ))}
            </div>
        </div>
    );
}
