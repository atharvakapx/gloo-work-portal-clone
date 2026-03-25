"use client";

import { SectionForm } from "@/components/house-rules/admin/section-form";
import { useTeamRuleSectionById } from "@/hooks/team-rules/useTeamRuleSectionById";
import { useUpdateTeamRuleSection } from "@/hooks/team-rules/useUpdateTeamRuleSection";
import { Button } from "@gloo-work-portal/ui/components/button";
import { Skeleton } from "@gloo-work-portal/ui/components/skeleton";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

export default function EditTeamRuleSectionPage() {
    const params = useParams<{ sectionId: string }>();
    const router = useRouter();
    const { data: section, isLoading } = useTeamRuleSectionById(
        params.sectionId
    );
    const { mutateAsync, isPending } = useUpdateTeamRuleSection();

    const handleSubmit = async (data: {
        title: string;
        tabTitle: string;
        slug: string;
        content: string;
        isPublished: boolean;
    }) => {
        const toast = new ToastNotification("update-section");
        toast.loading("Updating section...");

        try {
            await mutateAsync({ ...data, id: params.sectionId });
            toast.success("Section updated successfully!");
            router.push("/dashboard/house-rules/admin");
        } catch {
            toast.error("Failed to update section");
        }
    };

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/house-rules/admin">
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-4xl font-semibold">Edit Section</h1>
                </div>
            </div>

            <div className="p-8">
                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                ) : section ? (
                    <SectionForm
                        defaultValues={{
                            title: section.title ?? "",
                            tabTitle: section.tabTitle,
                            slug: section.slug,
                            content: section.content,
                            isPublished: section.isPublished,
                        }}
                        editId={section.id}
                        onSubmit={handleSubmit}
                        isSubmitting={isPending}
                        submitLabel="Save Changes"
                    />
                ) : (
                    <div className="text-muted-foreground text-center">
                        Section not found.
                    </div>
                )}
            </div>
        </>
    );
}
