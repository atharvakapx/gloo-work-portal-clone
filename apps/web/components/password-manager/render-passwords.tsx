"use client";

import type { Password } from "@gloo-work-portal/api-types";
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { useState } from "react";
import { RenderPassword } from "./render-password";

export function RenderPasswords({ data }: { data: Password[] }) {
    const [tab, setTab] = useState("all");

    return (
        <div className="flex h-full w-full flex-col gap-8">
            {/* Tabs for filters */}
            <Tabs value={tab} onValueChange={setTab} className="w-[400px]">
                <TabsList>
                    <TabsTrigger value="all">View All</TabsTrigger>
                    <TabsTrigger value="category">View by Category</TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Password cards */}
            {data.length > 0 ? (
                <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {data.map((p) => (
                        <RenderPassword key={p.id} data={p} />
                    ))}
                </div>
            ) : (
                <div className="flex h-full w-full items-center justify-center">
                    <p>No data found!</p>
                </div>
            )}
        </div>
    );
}
