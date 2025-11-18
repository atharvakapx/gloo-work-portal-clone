"use client";

import { ProjectsPage } from "@/components/projects/projects-page";
import { StatusToggle } from "@/components/projects/status-toggle";
import { type ProjectStatusValue } from "@gloo-work-portal/types/db";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useState } from "react";

export default function AllProjectsPage() {
    const [input, setInput] = useState("");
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
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">All Projects</h1>
                </div>

                {/* Tabs and Search */}
                <div className="flex w-full items-center justify-between px-8 pb-6">
                    <StatusToggle
                        status={statusTab}
                        onStatusChange={setStatusTab}
                    />

                    <div className="flex w-full max-w-80 items-center gap-2">
                        <Search size={20} className="translate-x-10" />
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full pl-10"
                            placeholder="Search by title"
                        />
                    </div>
                </div>
            </div>

            <ProjectsPage searchInput={debouncedInput} />
        </>
    );
}
