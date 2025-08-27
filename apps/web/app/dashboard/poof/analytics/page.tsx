import { PoofAnalytics } from "@/components/poof/poof-analytics";

export default function PoofAnalyticsPage() {
    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <h1 className="text-4xl font-semibold">Poof Analytics</h1>

            <PoofAnalytics />
        </div>
    );
}
