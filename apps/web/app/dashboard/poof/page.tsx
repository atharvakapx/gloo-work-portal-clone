"use client";

import { CreateCampaign } from "@/components/poof/create-campaign";
import { RenderCampaign } from "@/components/poof/render-campaign";
import { useCampaigns } from "@/hooks/campaigns/useCamapaigns";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";

export default function PoofTrackerPage() {
    const { data, isLoading, isError } = useCampaigns();

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!data) {
        return null;
    }

    return (
        <div className="h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full items-center justify-between">
                <h1 className="text-4xl font-semibold">Poof Tracker</h1>

                <CreateCampaign />
            </div>

            {/* render campaigns */}
            <div className="flex w-full flex-col gap-6">
                {data.campaigns.map((c) => (
                    <RenderCampaign key={c.id} campaign={c} />
                ))}
            </div>
        </div>
    );
}
