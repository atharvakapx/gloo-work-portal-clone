"use client";

import { LeaveBalanceCards } from "@/components/leave-manager/leave-balance-cards";
import { LeaveManagerCalendar } from "@/components/leave-manager/leave-manager-calendar";
import { useSession } from "@/lib/auth";
import { Button } from "@gloo-work-portal/ui/components/button";
import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";

export default function LeaveManagerPage() {
    const { data: session } = useSession();

    if (!session?.user) {
        return null;
    }

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Leave Manager</h1>

                    <div className="flex items-center gap-4">
                        <Button asChild>
                            <Link href="/dashboard/leave-manager/apply">
                                <IconPlus className="mr-2 h-4 w-4" />
                                Apply for Leave
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="px-8 pb-4">
                    <LeaveBalanceCards userId={session.user.id} />
                </div>
            </div>

            <div className="p-8">
                <LeaveManagerCalendar />
            </div>
        </>
    );
}
