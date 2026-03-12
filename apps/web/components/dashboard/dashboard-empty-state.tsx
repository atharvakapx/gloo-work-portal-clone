import type { LucideIcon } from "lucide-react";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

type DashboardEmptyStateProps = {
    message: string;
    icon?: LucideIcon;
    linkHref?: string;
    linkText?: string;
};

export function DashboardEmptyState({
    message,
    icon: Icon = CheckCircle2,
    linkHref,
    linkText,
}: DashboardEmptyStateProps) {
    return (
        <div className="flex min-h-28 flex-col items-center justify-center gap-2">
            <Icon className="text-muted-foreground/40 size-10" />
            <p className="text-muted-foreground text-sm">{message}</p>
            {linkHref && linkText && (
                <Link
                    href={linkHref}
                    className="text-primary text-xs hover:underline"
                >
                    {linkText}
                </Link>
            )}
        </div>
    );
}
