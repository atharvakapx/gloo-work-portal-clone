import { Button } from "@gloo-work-portal/ui/components/button";
import {
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@gloo-work-portal/ui/components/dialog";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import type { ReactNode } from "react";

interface GlassDialogContentProps {
    title: string;
    icon?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    onCancel?: () => void;
    onSubmit?: () => void;
    cancelText?: string;
    submitText?: string;
    isSubmitting?: boolean;
    className?: string;
    maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
}

export function GlassDialogContent({
    title,
    icon,
    children,
    footer,
    onCancel,
    onSubmit,
    cancelText = "Cancel",
    submitText = "Save",
    isSubmitting = false,
    className,
    maxWidth = "3xl",
}: GlassDialogContentProps) {
    const maxWidthClasses = {
        sm: "sm:max-w-sm",
        md: "sm:max-w-md",
        lg: "sm:max-w-lg",
        xl: "sm:max-w-xl",
        "2xl": "sm:max-w-2xl",
        "3xl": "sm:max-w-3xl",
        "4xl": "sm:max-w-4xl",
    };

    return (
        <DialogContent
            className={cn(
                "bg-card/90 border-border/50 p-8 backdrop-blur-xl",
                maxWidthClasses[maxWidth],
                className
            )}
        >
            <DialogHeader className="mb-8">
                <div className="flex items-center gap-3">
                    {icon && (
                        <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                            {icon}
                        </div>
                    )}
                    <DialogTitle className="text-card-foreground text-2xl font-bold">
                        {title}
                    </DialogTitle>
                </div>
            </DialogHeader>

            {children}

            {(footer || onCancel || onSubmit) && (
                <DialogFooter className="mt-8 gap-3">
                    {footer || (
                        <>
                            {onCancel && (
                                <DialogClose asChild>
                                    <Button
                                        variant="outline"
                                        className="bg-card/30 hover:bg-card/50"
                                        onClick={onCancel}
                                    >
                                        {cancelText}
                                    </Button>
                                </DialogClose>
                            )}

                            {onSubmit && (
                                <Button
                                    onClick={onSubmit}
                                    disabled={isSubmitting}
                                    className="bg-primary hover:bg-primary/90 shadow-lg"
                                >
                                    {isSubmitting ? "Saving..." : submitText}
                                </Button>
                            )}
                        </>
                    )}
                </DialogFooter>
            )}
        </DialogContent>
    );
}
