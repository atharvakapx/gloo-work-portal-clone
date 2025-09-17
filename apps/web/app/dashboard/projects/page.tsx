"use client";

import { UserProjectsPage } from "@/components/projects/user-projects-page";
import { Input } from "@gloo-work-portal/ui/components/input";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useState } from "react";

export default function ProjectsPage() {
    const [input, setInput] = useState("");
    const debouncedInput = useDebounce(input, 250);

    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Projects</h1>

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

            <UserProjectsPage searchInput={debouncedInput} />
        </>
    );
}
