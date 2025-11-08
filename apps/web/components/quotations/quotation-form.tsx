import { useSession } from "@/lib/auth";
import { FileText, Package, User } from "lucide-react";
import { SelectClient } from "../poof/select-client";
import { SelectProject } from "../poof/select-project";
import { GlassFormSection } from "../ui/glass";
import { ExternalCosts } from "./external-costs";
import { ServicesSection } from "./services-section";
import { TotalCosts } from "./total-costs";

export function QuotationForm() {
    const { data: session } = useSession();

    return (
        <div className="flex flex-col gap-6">
            <GlassFormSection
                title="Quotation Generator"
                description={`Submitted by ${session?.user?.name || session?.user?.email}`}
                icon={<User className="size-5" />}
            >
                <div></div>
            </GlassFormSection>

            {/* quotation details */}
            <GlassFormSection
                title="Quotation Details"
                description="Select the project and client."
                icon={<FileText className="size-5" />}
            >
                <div className="grid grid-cols-2 gap-8">
                    <SelectProject />

                    <SelectClient />
                </div>
            </GlassFormSection>

            {/* services */}
            <GlassFormSection
                title="Services"
                description="Select the services you want to add to the quotation."
                icon={<Package className="size-5" />}
            >
                <ServicesSection />
            </GlassFormSection>

            {/* external costs */}
            <ExternalCosts />

            {/* results */}
            <TotalCosts />
        </div>
    );
}
