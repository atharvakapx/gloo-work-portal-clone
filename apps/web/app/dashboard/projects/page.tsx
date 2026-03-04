"use client";

import { StatusToggle } from "@/components/projects/status-toggle";
import { UserProjectsPage } from "@/components/projects/user-projects-page";
import { ViewToggle } from "@/components/projects/view-toggle";
import type { ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useState } from "react";

type ViewType = "grid" | "list";

export default function ProjectsPage() {
    const [input, setInput] = useState("");
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["grid", "list"]).withDefault("list")
    );
    const [statusTab, setStatusTab] = useQueryState(
        "status",
        parseAsStringEnum<ProjectStatusValue>([
            "active",
            "completed",
        ]).withDefault("active")
    );
    const debouncedInput = useDebounce(input, 250);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title */}
                <div className="flex w-full items-center justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Projects</h1>

                    <div className="flex w-full max-w-80 items-center gap-2">
                        <Search size={20} className="translate-x-10" />
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full pl-10"
                            placeholder="Search by title, task or subtask"
                        />
                    </div>
                </div>

                {/* Tabs and Search */}
                <div className="flex w-full items-center justify-between px-8 pb-6">
                    <div className="flex items-center gap-3">
                        <StatusToggle
                            status={statusTab}
                            onStatusChange={setStatusTab}
                        />
                        <ViewToggle view={view} onViewChange={setView} />
                    </div>
                </div>
            </div>

            <UserProjectsPage searchInput={debouncedInput} viewMode={view} />
        </>
    );
}
