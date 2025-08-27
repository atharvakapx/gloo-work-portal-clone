import { CreateLead } from "@/components/leads/create-lead";
import { RenderLeads } from "@/components/leads/render-leads";

export default function LeadsPage() {
    return (
        <>
            <div className="bg-background border-border sticky top-0 z-50 flex w-full shrink-0 items-center justify-between border-b p-8">
                <h1 className="text-4xl font-semibold">Leads</h1>
                <CreateLead />
            </div>

            <div className="flex-1 overflow-auto p-8 pt-4">
                <RenderLeads />
            </div>
        </>
    );
}
