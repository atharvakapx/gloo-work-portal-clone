"use client";

import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { useState } from "react";
import { Passwords } from "./data";
import { RenderPassword } from "./render-password";

export function RenderPasswords() {
    const [tab, setTab] = useState("all");

    return (
        <div className="flex w-full flex-col gap-8">
            {/* Tabs for filters */}
            <Tabs value={tab} onValueChange={setTab} className="w-[400px]">
                <TabsList>
                    <TabsTrigger value="all">View All</TabsTrigger>
                    <TabsTrigger value="category">View by Category</TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Password cards */}
            <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {Passwords.map((p) => (
                    <RenderPassword key={p.name} data={p} />
                ))}
            </div>
        </div>
    );
}
