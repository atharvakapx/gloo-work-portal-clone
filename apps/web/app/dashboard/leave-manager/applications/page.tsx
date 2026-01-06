"use client";

import { LeaveApplicationsList } from "@/components/leave-manager/leave-applications-list";
import { useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconArrowLeft, IconPlus } from "@tabler/icons-react";
import Link from "next/link";

export default function LeaveApplicationsPage() {
    const { data: session } = useSession();

    if (!session?.user) {
        return null;
    }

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
                            My Applications
                        </h1>
                    </div>

                    <Button asChild>
                        <Link href="/dashboard/leave-manager/apply">
                            <IconPlus className="mr-2 h-4 w-4" />
                            Apply for Leave
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="p-8">
                <LeaveApplicationsList userId={session.user.id} />
            </div>
        </>
    );
}
