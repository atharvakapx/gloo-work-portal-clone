"use client";

import type { Password, User } from "@gloo-work-portal/api-types";
import {
    PASSWORD_CATEGORIES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { PasswordCategoryValue } from "@gloo-work-portal/types/db";
import { Input } from "@gloo-work-portal/ui/components/input";
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { Search } from "lucide-react";
import { useState } from "react";
import { RenderPassword } from "./render-password";

export function RenderPasswords({
    data,
    user,
    input,
    onInputChange,
    refetch,
}: {
    data: Password[];
    user: User;
    onInputChange: (e: string) => void;
    input: string;
    refetch: () => void;
}) {
    const [tab, setTab] = useState("all");

    const categories = Object.values(PASSWORD_CATEGORIES);

    const passwordsByCategory: Record<PasswordCategoryValue, Password[]> =
        categories.reduce(
            (acc, category) => {
                acc[category] = [];
                return acc;
            },
            {} as Record<PasswordCategoryValue, Password[]>
        );

    data.forEach((item) => {
        if (item.category in passwordsByCategory) {
            passwordsByCategory[item.category].push(item);
        }
    });

    // refetch manually on Enter key (to make sure we cover both debounce and user intent)
    function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Enter") {
            refetch();
        }
    }

    return (
        <div className="flex h-full w-full flex-col gap-8">
            {/* Tabs for filters */}
            <div className="flex w-full items-center justify-between">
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
                        onChange={(e) => onInputChange(e.target.value)}
                        className="w-full pl-10"
                        placeholder="Search by name"
                        onKeyDown={handleInputKeyDown}
                    />
                </div>

                <div className="w-40" />
            </div>

            {/* Password cards */}
            {data.length > 0 ? (
                tab == "all" ? (
                    <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                        {data.map((p) => (
                            <RenderPassword
                                key={p.id}
                                data={p}
                                canEdit={
                                    user.type === USER_TYPES.ADMIN ||
                                    user.id === p.createdBy.id
                                }
                            />
                        ))}
                    </div>
                ) : (
                    // Category view
                    <div className="flex flex-col gap-12">
                        {categories.map((category) => {
                            const categoryPasswords =
                                passwordsByCategory[category];
                            if (categoryPasswords.length === 0) return null;

                            return (
                                <div
                                    key={category}
                                    className="flex flex-col gap-4"
                                >
                                    <h2 className="text-xl font-semibold capitalize">
                                        {category}
                                    </h2>
                                    <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                                        {categoryPasswords.map((p) => (
                                            <RenderPassword
                                                key={p.id}
                                                data={p}
                                                canEdit={
                                                    user.type ===
                                                        USER_TYPES.ADMIN ||
                                                    p.createdBy.id === user.id
                                                }
                                            />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )
            ) : (
                <div className="flex h-full w-full items-center justify-center">
                    <p>No data found!</p>
                </div>
            )}
        </div>
    );
}
