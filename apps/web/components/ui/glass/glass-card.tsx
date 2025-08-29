import { cn } from "@gloo-work-portal/ui/lib/utils";
import type { ReactNode } from "react";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    variant?: "default" | "elevated" | "subtle";
}

export function GlassCard({
    children,
    className,
    variant = "default",
    ...props
}: GlassCardProps) {
    const variants = {
        default:
            "bg-card/50 backdrop-blur-sm border border-border/50 shadow-lg",
        elevated:
            "bg-card/60 backdrop-blur-md border border-border/60 shadow-xl",
        subtle: "bg-card/30 backdrop-blur-sm border border-border/30 shadow-sm",
    };

    return (
        <div
            className={cn("rounded-2xl p-6", variants[variant], className)}
            {...props}
        >
            {children}
        </div>
    );
}
