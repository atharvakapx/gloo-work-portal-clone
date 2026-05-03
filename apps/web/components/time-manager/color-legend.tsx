"use client";

import { TIME_MANAGER_COLORS } from "@/lib/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@gloo-work-portal/ui/components/popover";
import {
    AlertCircle,
    Briefcase,
    Folder,
    Info,
    Megaphone,
    Palmtree,
    Pause,
    RefreshCw,
} from "lucide-react";
import { useTheme } from "next-themes";

type LegendItem = {
    label: string;
    description: string;
    icon: React.ReactNode;
    colorKey: keyof typeof TIME_MANAGER_COLORS;
};

const LEGEND_ITEMS: LegendItem[] = [
    {
        label: "Projects",
        description: "Project-related time entries",
        icon: <Folder size={14} />,
        colorKey: "projects",
    },
    {
        label: "Retainers",
        description: "Retainer client work",
        icon: <RefreshCw size={14} />,
        colorKey: "retainers",
    },
    {
        label: "Pitch",
        description: "Business development & pitches",
        icon: <Megaphone size={14} />,
        colorKey: "pitch",
    },
    {
        label: "Administrative",
        description: "Internal meetings & admin tasks",
        icon: <Briefcase size={14} />,
        colorKey: "administrative",
    },
    {
        label: "Standby",
        description: "Standby / on-hold time",
        icon: <Pause size={14} />,
        colorKey: "standby",
    },
    {
        label: "Leave",
        description: "Time off and leave days",
        icon: <Palmtree size={14} />,
        colorKey: "leave",
    },
    {
        label: "High Priority",
        description: "Urgent tasks requiring immediate attention",
        icon: <AlertCircle size={14} />,
        colorKey: "highPriority",
    },
    // {
    //     label: "Google Calendar",
    //     description: "Synced busy slots from Google Calendar",
    //     icon: <Calendar size={14} />,
    //     colorKey: "busy",
    // },
];

export function ColorLegend() {
    const { resolvedTheme } = useTheme();
    const isDarkMode = resolvedTheme === "dark";
    const themeKey = isDarkMode ? "dark" : "light";

    return (
        <Popover>
            <PopoverTrigger className="bg-muted/50 border-border hover:bg-accent text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors">
                <Info className="size-4" />
                <span>Color Guide</span>
            </PopoverTrigger>

            <PopoverContent className="w-[340px] p-0" align="end">
                <div className="border-border border-b px-4 py-3">
                    <h4 className="text-foreground text-sm font-semibold">
                        Category Colors
                    </h4>
                    <p className="text-muted-foreground text-xs">
                        Time entries are color-coded by category
                    </p>
                </div>
                <div className="grid gap-1 p-2">
                    {LEGEND_ITEMS.map((item) => {
                        const colors =
                            TIME_MANAGER_COLORS[item.colorKey][themeKey];
                        return (
                            <div
                                key={item.label}
                                className="hover:bg-muted/50 flex items-center gap-3 rounded-md px-2 py-2 transition-colors"
                            >
                                <div
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg border-l-[3px]"
                                    style={{
                                        backgroundColor: colors.bgFallback,
                                        borderLeftColor: colors.borderFallback,
                                    }}
                                >
                                    <span
                                        style={{ color: colors.borderFallback }}
                                    >
                                        {item.icon}
                                    </span>
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="text-foreground text-sm font-medium">
                                        {item.label}
                                    </span>
                                    <span className="text-muted-foreground truncate text-xs">
                                        {item.description}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}
