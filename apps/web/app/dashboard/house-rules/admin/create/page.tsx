"use client";

import { SectionForm } from "@/components/house-rules/admin/section-form";
import { useCreateTeamRuleSection } from "@/hooks/team-rules/useCreateTeamRuleSection";
import { Button } from "@gloo-work-portal/ui/components/button";
import { ToastNotification } from "@gloo-work-portal/ui/lib/utils";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CreateTeamRuleSectionPage() {
    const router = useRouter();
    const { mutateAsync, isPending } = useCreateTeamRuleSection();

    const handleSubmit = async (data: {
        title: string;
        tabTitle: string;
        slug: string;
        content: string;
        isPublished: boolean;
    }) => {
        const toast = new ToastNotification("create-section");
        toast.loading("Creating section...");

        try {
            await mutateAsync(data);
            toast.success("Section created successfully!");
            router.push("/dashboard/house-rules/admin");
        } catch {
            toast.error("Failed to create section");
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
                    <h1 className="text-4xl font-semibold">
                        Create New Section
                    </h1>
                </div>
            </div>

            <div className="p-8">
                <SectionForm
                    onSubmit={handleSubmit}
                    isSubmitting={isPending}
                    submitLabel="Create Section"
                />
            </div>
        </>
    );
}
