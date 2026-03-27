"use client";

import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { mapAppAccesses } from "@/lib/mapAppAccesses";
import { APPS, USER_TYPES } from "@gloo-work-portal/constants/db";
import type { AppValue } from "@gloo-work-portal/types/db";
import {
    Briefcase,
    CalendarPlus,
    Clock,
    FileText,
    type LucideIcon,
    PlaneTakeoff,
    UserPlus,
} from "lucide-react";
import Link from "next/link";

type QuickAction = {
    label: string;
    href: string;
    icon: LucideIcon;
    appKey: AppValue;
};

const QUICK_ACTIONS: QuickAction[] = [
    {
        label: "Log Time",
        href: "/dashboard/time-manager",
        icon: Clock,
        appKey: APPS.TIME_MANAGER,
    },
    {
        label: "Submit Expense",
        href: "/dashboard/expenses/create",
        icon: FileText,
        appKey: APPS.SUBMIT_EXPENSE_FORM,
    },
    {
        label: "Apply Leave",
        href: "/dashboard/leave-manager/apply",
        icon: PlaneTakeoff,
        appKey: APPS.LEAVE_MANAGER,
    },
    {
        label: "View Tasks",
        href: "/dashboard/time-manager?view=queue",
        icon: Briefcase,
        appKey: APPS.TIME_MANAGER,
    },
    {
        label: "View Calendar",
        href: "/dashboard/time-manager?view=calendar",
        icon: CalendarPlus,
        appKey: APPS.TIME_MANAGER,
    },
    {
        label: "Create Lead",
        href: "/dashboard/leads?createLead=true",
        icon: UserPlus,
        appKey: APPS.SALES_MANAGER,
    },
];

export function QuickActions() {
    const { data: session } = useSession();
    const userId = session?.user?.id ?? "";
    const isAdmin = session?.user?.type === USER_TYPES.ADMIN;
    const { data: user } = useUser(userId, !!userId);

    const appAccessMap = mapAppAccesses(user?.appAccesses);

    const visibleActions = QUICK_ACTIONS.filter((action) => {
        if (isAdmin) return true;
        return !!appAccessMap[action.appKey];
    });

    if (visibleActions.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2">
            {visibleActions.map((action) => (
                <Link
                    key={action.href}
                    href={action.href}
                    className="bg-muted/50 hover:bg-muted flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
                >
                    <action.icon className="size-4" />
                    {action.label}
                </Link>
            ))}
        </div>
    );
}
