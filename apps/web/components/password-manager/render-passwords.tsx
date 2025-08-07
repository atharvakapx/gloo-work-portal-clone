"use client";

import type { Password, User } from "@gloo-work-portal/api-types";
import {
    PASSWORD_CATEGORIES,
    USER_TYPES,
} from "@gloo-work-portal/constants/db";
import type { PasswordCategoryValue } from "@gloo-work-portal/types/db";
import {
    Tabs,
    TabsList,
    TabsTrigger,
} from "@gloo-work-portal/ui/components/tabs";
import { useState } from "react";
import { RenderPassword } from "./render-password";

export function RenderPasswords({
    data,
    user,
}: {
    data: Password[];
    user: User;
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

    return (
        <div className="flex h-full w-full flex-col gap-8">
            {/* Tabs for filters */}
            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    <TabsTrigger value="all">View All</TabsTrigger>
                    <TabsTrigger value="category">View by Category</TabsTrigger>
                </TabsList>
            </Tabs>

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
