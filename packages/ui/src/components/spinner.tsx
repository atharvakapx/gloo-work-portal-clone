"use client";

import { Loader2 } from "lucide-react";
import { cn } from "../lib/utils";

type SpinnerProps = React.ComponentProps<"span"> & {
    size?: "xs" | "sm" | "md" | "lg" | "xl";
};

export function Spinner({ size = "md", className }: SpinnerProps) {
    const classNames = {
        xs: "h-3 w-3",
        sm: "h-4 w-4",
        md: "h-6 w-6",
        lg: "h-8 w-8",
        xl: "h-10 w-10",
    };

    return (
        <Loader2 className={cn("animate-spin", classNames[size], className)} />
    );
}
