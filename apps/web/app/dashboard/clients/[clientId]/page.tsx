"use client";

import { ClientDetails } from "@/components/clients/client-details";
import { ClientProjects } from "@/components/clients/client-projects";

export default function ClientPage() {
    return (
        <div className="flex max-h-full w-full flex-col justify-center overflow-auto">
            <ClientDetails />

            <ClientProjects />
        </div>
    );
}
