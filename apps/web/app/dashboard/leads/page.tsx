"use client";

import { CreateLead } from "@/components/leads/create-lead";
import { LeadsTable } from "@/components/leads/leads-table";
import { RenderLeads } from "@/components/leads/render-leads";
import { ViewToggle } from "@/components/leads/view-toggle";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { parseAsStringEnum, useQueryState } from "nuqs";
import { useState } from "react";

type ViewType = "kanban" | "table";

export default function LeadsPage() {
    const [view, setView] = useQueryState(
        "view",
        parseAsStringEnum<ViewType>(["kanban", "table"]).withDefault("kanban")
    );

    const [searchInput, setSearchInput] = useState("");
    const debouncedSearchInput = useDebounce(searchInput, 250);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title and Add Button */}
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Leads</h1>
                    <div className="flex items-center gap-4">
                        <CreateLead />
                    </div>
                </div>

                {/* View Toggle and Search */}
                <div className="flex w-full items-center justify-between px-8 pb-6">
                    <ViewToggle view={view} onViewChange={setView} />

                    {view === "table" && (
                        <div className="flex w-full max-w-80 items-center gap-2">
                            <Search size={20} className="translate-x-10" />
                            <Input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="w-full pl-10"
                                placeholder="Search by project or company name"
                            />
                        </div>
                    )}
                </div>
            </div>

            <div className="h-full flex-1 overflow-auto">
                {view === "kanban" ? (
                    <div className="p-8 pt-4">
                        <RenderLeads />
                    </div>
                ) : (
                    <LeadsTable searchInput={debouncedSearchInput} />
                )}
            </div>
        </>
    );
}
