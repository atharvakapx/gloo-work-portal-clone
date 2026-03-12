import {
    Briefcase,
    CalendarPlus,
    Clock,
    FileText,
    PlaneTakeoff,
    UserPlus,
} from "lucide-react";
import Link from "next/link";

const QUICK_ACTIONS = [
    {
        label: "Log Time",
        href: "/dashboard/time-manager",
        icon: Clock,
    },
    {
        label: "Submit Expense",
        href: "/dashboard/expenses",
        icon: FileText,
    },
    {
        label: "Apply Leave",
        href: "/dashboard/leave-manager",
        icon: PlaneTakeoff,
    },
    {
        label: "View Tasks",
        href: "/dashboard/time-manager?view=tasks",
        icon: Briefcase,
    },
    {
        label: "View Calendar",
        href: "/dashboard/time-manager?view=calendar",
        icon: CalendarPlus,
    },
    {
        label: "Create Lead",
        href: "/dashboard/leads",
        icon: UserPlus,
    },
] as const;

export function QuickActions() {
    return (
        <div className="flex flex-wrap gap-2">
            {QUICK_ACTIONS.map((action) => (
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
