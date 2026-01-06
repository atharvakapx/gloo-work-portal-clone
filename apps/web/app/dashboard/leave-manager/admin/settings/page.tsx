"use client";

import { LeaveSettingsForm } from "@/components/leave-manager/admin/leave-settings-form";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

export default function LeaveSettingsPage() {
    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/leave-manager/admin">
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-4xl font-semibold">Leave Settings</h1>
                </div>
            </div>

            <div className="mx-auto max-w-2xl p-8">
                <LeaveSettingsForm />
            </div>
        </>
    );
}
