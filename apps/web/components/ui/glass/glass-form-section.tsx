import type { ReactNode } from "react";
import { GlassCard } from "./glass-card";

interface GlassFormSectionProps {
    title?: string;
    description?: string;
    icon?: ReactNode;
    children: ReactNode;
    className?: string;
    variant?: "default" | "elevated" | "subtle";
}

export function GlassFormSection({
    title,
    description,
    icon,
    children,
    className,
    variant = "default",
}: GlassFormSectionProps) {
    return (
        <GlassCard variant={variant} className={className}>
            {(title || description || icon) && (
                <div className="mb-6">
                    {(title || icon) && (
                        <div className="mb-2 flex items-center gap-3">
                            {icon && (
                                <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                                    {icon}
                                </div>
                            )}
                            {title && (
                                <h3 className="text-card-foreground text-lg font-semibold">
                                    {title}
                                </h3>
                            )}
                        </div>
                    )}
                    {description && (
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                    )}
                </div>
            )}
            {children}
        </GlassCard>
    );
}
