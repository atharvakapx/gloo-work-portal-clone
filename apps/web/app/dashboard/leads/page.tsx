import { CreateLead } from "@/components/leads/create-lead";
import { RenderLeads } from "@/components/leads/render-leads";

export default function LeadsPage() {
    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-y-auto p-8">
            <div className="flex w-full shrink-0 justify-between">
                <h1 className="text-4xl font-semibold">Leads</h1>

                <CreateLead />
            </div>

            <div className="h-full w-full min-w-0 max-w-[calc(100vw-350px)] flex-1 overflow-auto">
                <RenderLeads />
            </div>
        </div>
    );
}
