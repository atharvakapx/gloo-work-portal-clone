"use client";

import { AdminLeaveOverview } from "@/components/leave-manager/admin/admin-leave-overview";
import { ApplyOnBehalfDialog } from "@/components/leave-manager/admin/apply-on-behalf-dialog";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconArrowLeft, IconUserPlus } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

export default function AdminLeaveManagerPage() {
    const [showApplyOnBehalf, setShowApplyOnBehalf] = useState(false);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between p-8 pb-6">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href="/dashboard/leave-manager">
                                <IconArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <h1 className="text-4xl font-semibold">
                            Leave Manager Admin
                        </h1>
                    </div>
                    <Button onClick={() => setShowApplyOnBehalf(true)}>
                        <IconUserPlus className="mr-2 h-4 w-4" />
                        Apply on Behalf
                    </Button>
                </div>
            </div>

            <div className="p-8">
                <AdminLeaveOverview />
            </div>

            <ApplyOnBehalfDialog
                open={showApplyOnBehalf}
                onClose={() => setShowApplyOnBehalf(false)}
            />
        </>
    );
}
