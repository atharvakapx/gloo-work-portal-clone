"use client";

import { TeamRulesViewer } from "@/components/house-rules/team-rules-viewer";

export default function HouseRulesPage() {
    return (
        <div className="flex w-full flex-1 flex-col gap-8 overflow-auto scroll-smooth rounded-lg py-8">
            <TeamRulesViewer />
        </div>
    );
}
