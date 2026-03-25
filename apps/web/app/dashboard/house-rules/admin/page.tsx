"use client";

import { SectionList } from "@/components/house-rules/admin/section-list";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconArrowLeft } from "@tabler/icons-react";
import { Plus } from "lucide-react";
import Link from "next/link";

export default function AdminTeamRulesPage() {
    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between p-8 pb-6">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/dashboard/house-rules">
                                <IconArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <h1 className="text-4xl font-semibold">
                            Manage Team Rules
                        </h1>
                    </div>
                    <Button asChild>
                        <Link href="/dashboard/house-rules/admin/create">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Section
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="p-8">
                <SectionList />
            </div>
        </>
    );
}
