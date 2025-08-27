import { LeadsAnalytics } from "@/components/leads/leads-analytics";

export default function LeadsAnalyticsPage() {
    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Analytics</h1>
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <LeadsAnalytics />
            </div>
        </>
    );
}
