"use client";

import { CreateLead } from "@/components/leads/create-lead";
import { useLeads } from "@/hooks/leads/useLeads";
import { useUser } from "@/hooks/users/userUser";
import { useSession } from "@/lib/auth";
import { PageError } from "@gloo-work-portal/ui/components/page-error";
import { PageLoading } from "@gloo-work-portal/ui/components/page-loading";
import { useRouter } from "next/navigation";

export default function LeadsPage() {
    const router = useRouter();

    const { data: session } = useSession();
    const { data: user } = useUser(session?.user.id as string);

    const { data, isLoading, isError } = useLeads();

    if (isLoading) {
        return <PageLoading />;
    }

    if (isError) {
        return <PageError />;
    }

    if (!data || !user) {
        return null;
    }

    return (
        <div className="h-full max-h-full w-full space-y-8 overflow-auto p-8">
            <div className="flex w-full justify-between">
                <h1 className="text-4xl font-semibold">Leads</h1>

                <CreateLead />
            </div>
        </div>
    );
}
