"use client";

import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@gloo-work-portal/ui/components/collapsible";
import { cn } from "@gloo-work-portal/ui/lib/utils";
import { ChevronDown, Palette } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";

type LegendItem = {
    label: string;
    description: string;
    colors: {
        light: { bg: string; border: string };
        dark: { bg: string; border: string };
    };
};

const LEGEND_ITEMS: LegendItem[] = [
    {
        label: "High Priority",
        description: "Urgent tasks marked as high priority",
        colors: {
            light: { bg: "rgba(253, 45, 125, 0.25)", border: "#fd2d7d" },
            dark: { bg: "rgba(253, 45, 125, 0.25)", border: "#fd2d7d" },
        },
    },
    {
        label: "Tasks",
        description: "Regular task assignments",
        colors: {
            light: { bg: "rgba(245, 245, 245, 0.8)", border: "#e5e5e5" },
            dark: { bg: "rgba(38, 38, 38, 0.8)", border: "#404040" },
        },
    },
    {
        label: "Administrative",
        description: "Administrative blocks and meetings",
        colors: {
            light: { bg: "#e9d5ff", border: "#a855f7" },
            dark: { bg: "#581c87", border: "#c084fc" },
        },
    },
    {
        label: "Leave",
        description: "Time off and leave entries",
        colors: {
            light: { bg: "#fce7f3", border: "#ec4899" },
            dark: { bg: "#831843", border: "#f472b6" },
        },
    },
    {
        label: "Google Calendar",
        description: "Synced busy slots from Google Calendar",
        colors: {
            light: { bg: "#e0e7ff", border: "#6366f1" },
            dark: { bg: "#312e81", border: "#818cf8" },
        },
    },
];

export function ColorLegend() {
    const { resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark";
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger className="bg-card/50 border-border hover:bg-accent flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors">
                <Palette className="text-muted-foreground size-4" />
                <span className="text-muted-foreground text-sm">
                    Color Legend
                </span>
                <ChevronDown
                    className={cn(
                        "text-muted-foreground size-4 transition-transform",
                        isOpen && "rotate-180"
                    )}
                />
            </CollapsibleTrigger>

            <CollapsibleContent className="bg-card border-border absolute right-0 z-50 mt-2 w-72 rounded-lg border p-3 shadow-lg">
                <div className="flex flex-col gap-2">
                    <h4 className="text-foreground mb-1 text-sm font-semibold">
                        Time Entry Colors
                    </h4>
                    {LEGEND_ITEMS.map((item) => {
                        const colors = isDarkMode
                            ? item.colors.dark
                            : item.colors.light;
                        return (
                            <div
                                key={item.label}
                                className="flex items-center gap-3"
                            >
                                <div
                                    className="size-5 shrink-0 rounded border-l-4"
                                    style={{
                                        backgroundColor: colors.bg,
                                        borderLeftColor: colors.border,
                                    }}
                                />
                                <div className="flex flex-col">
                                    <span className="text-foreground text-sm font-medium">
                                        {item.label}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {item.description}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </CollapsibleContent>
        </Collapsible>
    );
}
