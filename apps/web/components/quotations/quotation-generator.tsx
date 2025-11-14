"use client";

import { useSession } from "@/lib/auth";
import { QUOTATION_PRICING_TYPES } from "@gloo-work-portal/constants/db";
import { FileText, Package, User } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { SelectClient } from "../poof/select-client";
import { SelectProject } from "../poof/select-project";
import { GlassFormSection } from "../ui/glass";
import { ExternalCosts } from "./external-costs";
import { GenerateModal } from "./generate-modal";
import { ServicesSection } from "./services-section";
import { TotalCosts } from "./total-costs";

export function QuotationGenerator() {
    const { data: session } = useSession();
    const methods = useForm({
        defaultValues: {
            pricingType: QUOTATION_PRICING_TYPES.AGENCY,
            clientId: "",
            projectId: "",
            services: [],
        },
    });

    return (
        <div className="max-h-full w-full flex-1 overflow-auto p-6 sm:p-10">
            <FormProvider {...methods}>
                <div className="mx-auto flex h-full w-full max-w-5xl flex-col gap-6 rounded-2xl p-8 shadow-2xl">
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

                    {/* button */}
                    <GenerateModal />
                </div>
            </FormProvider>
        </div>
    );
}
