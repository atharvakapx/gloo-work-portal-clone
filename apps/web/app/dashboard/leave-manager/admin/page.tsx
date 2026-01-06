"use client";

import { AdminLeaveOverview } from "@/components/leave-manager/admin/admin-leave-overview";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";

export default function AdminLeaveManagerPage() {
    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center gap-4 p-8 pb-6">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/leave-manager">
                            <IconArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <h1 className="text-4xl font-semibold">
                        Leave Manager Admin
                    </h1>
                </div>
            </div>

            <div className="p-8">
                <AdminLeaveOverview />
            </div>
        </>
    );
}
