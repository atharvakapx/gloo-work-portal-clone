"use client";

import { CreatePassword } from "@/components/password-manager/create-password";
import { UserPasswordsPage } from "@/components/password-manager/user-passwords-page";
import { Input } from "@gloo-work-portal/ui/components/input";
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { useDebounce } from "@gloo-work-portal/ui/hooks/useDebounce";
import { Search } from "lucide-react";
import { useState } from "react";

export default function PasswordManagerPage() {
    const [input, setInput] = useState("");
    const [tab, setTab] = useState("all");

    const debouncedInput = useDebounce(input, 250);

    return (
        <>
            <div className="bg-background/95 border-border sticky top-0 z-50 w-full shrink-0 border-b backdrop-blur-sm">
                {/* Title and Add Button */}
                <div className="flex w-full justify-between p-8 pb-4">
                    <h1 className="text-4xl font-semibold">Password Manager</h1>
                    <CreatePassword />
                </div>

                {/* Search and Tabs */}
                <div className="flex w-full items-center justify-between px-8 pb-6">
                    <Tabs value={tab} onValueChange={setTab}>
                        <TabsList>
                            <TabsTrigger value="all">View All</TabsTrigger>
                            <TabsTrigger value="category">
                                View by Category
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="flex w-full max-w-80 items-center gap-2">
                        <Search size={20} className="translate-x-10" />
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full pl-10"
                            placeholder="Search by name"
                        />
                    </div>
                </div>
            </div>

            <UserPasswordsPage searchInput={debouncedInput} selectedTab={tab} />
        </>
    );
}
