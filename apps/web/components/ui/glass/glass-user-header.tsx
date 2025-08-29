import { Label } from "@gloo-work-portal/ui/components/label";
import type { ReactNode } from "react";
import { GlassCard } from "./glass-card";

interface GlassUserHeaderProps {
    name?: string;
    email?: string;
    title?: string;
    avatar?: ReactNode;
    label?: string;
    description?: string;
    className?: string;
    variant?: "default" | "elevated" | "subtle";
}

export function GlassUserHeader({
    name,
    email,
    title,
    avatar,
    label,
    description,
    className,
    variant = "default",
}: GlassUserHeaderProps) {
    // Generate avatar from name if no avatar provided
    const defaultAvatar = (
        <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
            <span className="text-lg font-bold">
                {name?.charAt(0)?.toUpperCase() || "U"}
            </span>
        </div>
    );

    return (
        <GlassCard variant={variant} className={className}>
            <div className="flex items-center gap-3">
                {avatar || defaultAvatar}
                <div className="flex-1">
                    {label && (
                        <Label className="text-muted-foreground text-sm font-medium">
                            {label}
                        </Label>
                    )}
                    <div className="text-card-foreground text-lg font-bold">
                        {name}
                    </div>
                    {email && (
                        <div className="text-muted-foreground text-sm">
                            {email}
                        </div>
                    )}
                    {title && (
                        <div className="text-muted-foreground text-sm">
                            {title}
                        </div>
                    )}
                    {description && (
                        <div className="text-muted-foreground mt-1 text-sm">
                            {description}
                        </div>
                    )}
                </div>
            </div>
        </GlassCard>
    );
}
