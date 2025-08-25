import { LeadsAnalytics } from "@/components/leads/leads-analytics";

export default function LeadsAnalyticsPage() {
    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <h1 className="text-4xl font-semibold">Analytics</h1>

            <LeadsAnalytics />
        </div>
    );
}
